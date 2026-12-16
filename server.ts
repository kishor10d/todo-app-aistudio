import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearCompletedTodos,
  createCategory,
  createTodo,
  deleteCategory,
  deleteTodo,
  getCategoryById,
  getTodoSummary,
  listCategories,
  listTodos,
  updateTodo,
} from './src/db/database.ts';
import type { CategoryColor, Priority } from './src/types.ts';

const VALID_PRIORITIES = new Set<Priority>(['high', 'medium', 'low']);
const VALID_COLORS = new Set<CategoryColor>([
  'slate',
  'blue',
  'emerald',
  'amber',
  'rose',
  'violet',
]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parsePositiveInt(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

async function startServer(): Promise<void> {
  const app = express();
  const port = process.env.PORT ? Number(process.env.PORT) : 3000;

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/categories', (_req, res) => {
    try {
      res.json({ categories: listCategories() });
    } catch {
      res.status(500).json({ error: 'Failed to load categories' });
    }
  });

  app.post('/api/categories', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!body || typeof body.name !== 'string') {
        res.status(400).json({ error: 'Category name is required' });
        return;
      }

      const name = body.name.trim();
      if (name.length === 0 || name.length > 40) {
        res.status(400).json({ error: 'Category name must be between 1 and 40 characters' });
        return;
      }

      const colorInput = typeof body.color === 'string' ? body.color : 'slate';
      if (!VALID_COLORS.has(colorInput as CategoryColor)) {
        res.status(400).json({ error: 'Invalid category color' });
        return;
      }

      const category = createCategory(name, colorInput as CategoryColor);
      res.status(201).json({ category });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.includes('UNIQUE constraint failed')) {
        res.status(409).json({ error: 'A category with that name already exists' });
        return;
      }
      res.status(500).json({ error: 'Failed to create category' });
    }
  });

  app.delete('/api/categories/:id', (req, res) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid category id' });
        return;
      }

      const deleted = deleteCategory(id);
      if (!deleted) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }

      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete category' });
    }
  });

  app.get('/api/todos', (req, res) => {
    try {
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all';
      const status: 'all' | 'active' | 'completed' =
        rawStatus === 'active' || rawStatus === 'completed' ? rawStatus : 'all';

      let categoryId: number | 'uncategorized' | null = null;
      if (typeof req.query.categoryId === 'string' && req.query.categoryId.length > 0) {
        if (req.query.categoryId === 'uncategorized') {
          categoryId = 'uncategorized';
        } else {
          const parsed = parsePositiveInt(req.query.categoryId);
          if (parsed === null) {
            res.status(400).json({ error: 'Invalid category filter' });
            return;
          }
          categoryId = parsed;
        }
      }

      let priority: Priority | null = null;
      if (typeof req.query.priority === 'string' && req.query.priority.length > 0) {
        if (!VALID_PRIORITIES.has(req.query.priority as Priority)) {
          res.status(400).json({ error: 'Invalid priority filter' });
          return;
        }
        priority = req.query.priority as Priority;
      }

      const search = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
      const rawSort = typeof req.query.sort === 'string' ? req.query.sort : 'priority';
      const sort: 'priority' | 'due_date' | 'newest' =
        rawSort === 'due_date' || rawSort === 'newest' ? rawSort : 'priority';

      const todos = listTodos({ status, categoryId, priority, search, sort });
      const summary = getTodoSummary();
      const categories = listCategories();

      res.json({ todos, summary, categories });
    } catch {
      res.status(500).json({ error: 'Failed to load tasks' });
    }
  });

  app.post('/api/todos', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!body || typeof body.title !== 'string') {
        res.status(400).json({ error: 'Task title is required' });
        return;
      }

      const title = body.title.trim();
      if (title.length === 0 || title.length > 160) {
        res.status(400).json({ error: 'Task title must be between 1 and 160 characters' });
        return;
      }

      let notes = '';
      if (body.notes !== undefined && body.notes !== null) {
        if (typeof body.notes !== 'string' || body.notes.length > 1000) {
          res.status(400).json({ error: 'Notes must be 1000 characters or fewer' });
          return;
        }
        notes = body.notes.trim();
      }

      const priorityInput = typeof body.priority === 'string' ? body.priority : 'medium';
      if (!VALID_PRIORITIES.has(priorityInput as Priority)) {
        res.status(400).json({ error: 'Priority must be high, medium, or low' });
        return;
      }

      let categoryId: number | null = null;
      if (body.categoryId !== undefined && body.categoryId !== null && body.categoryId !== '') {
        if (typeof body.categoryId !== 'number' || !Number.isSafeInteger(body.categoryId) || body.categoryId <= 0) {
          res.status(400).json({ error: 'Invalid category id' });
          return;
        }
        if (!getCategoryById(body.categoryId)) {
          res.status(400).json({ error: 'Selected category does not exist' });
          return;
        }
        categoryId = body.categoryId;
      }

      let dueDate: string | null = null;
      if (body.dueDate !== undefined && body.dueDate !== null && body.dueDate !== '') {
        if (typeof body.dueDate !== 'string' || !isValidIsoDate(body.dueDate)) {
          res.status(400).json({ error: 'Due date must be a valid YYYY-MM-DD date' });
          return;
        }
        dueDate = body.dueDate;
      }

      const todo = createTodo({
        title,
        notes,
        priority: priorityInput as Priority,
        categoryId,
        dueDate,
      });

      res.status(201).json({ todo });
    } catch {
      res.status(500).json({ error: 'Failed to create task' });
    }
  });

  app.delete('/api/todos/completed', (_req, res) => {
    try {
      const removed = clearCompletedTodos();
      res.json({ removed });
    } catch {
      res.status(500).json({ error: 'Failed to clear completed tasks' });
    }
  });

  app.patch('/api/todos/:id', (req, res) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid task id' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid update payload' });
        return;
      }

      const updates: {
        title?: string;
        notes?: string;
        completed?: boolean;
        priority?: Priority;
        categoryId?: number | null;
        dueDate?: string | null;
      } = {};

      if (body.title !== undefined) {
        if (typeof body.title !== 'string') {
          res.status(400).json({ error: 'Task title must be text' });
          return;
        }
        const trimmed = body.title.trim();
        if (trimmed.length === 0 || trimmed.length > 160) {
          res.status(400).json({ error: 'Task title must be between 1 and 160 characters' });
          return;
        }
        updates.title = trimmed;
      }

      if (body.notes !== undefined) {
        if (typeof body.notes !== 'string' || body.notes.length > 1000) {
          res.status(400).json({ error: 'Notes must be 1000 characters or fewer' });
          return;
        }
        updates.notes = body.notes.trim();
      }

      if (body.completed !== undefined) {
        if (typeof body.completed !== 'boolean') {
          res.status(400).json({ error: 'Completed flag must be a boolean' });
          return;
        }
        updates.completed = body.completed;
      }

      if (body.priority !== undefined) {
        if (typeof body.priority !== 'string' || !VALID_PRIORITIES.has(body.priority as Priority)) {
          res.status(400).json({ error: 'Priority must be high, medium, or low' });
          return;
        }
        updates.priority = body.priority as Priority;
      }

      if (body.categoryId !== undefined) {
        if (body.categoryId === null || body.categoryId === '') {
          updates.categoryId = null;
        } else if (
          typeof body.categoryId === 'number' &&
          Number.isSafeInteger(body.categoryId) &&
          body.categoryId > 0
        ) {
          if (!getCategoryById(body.categoryId)) {
            res.status(400).json({ error: 'Selected category does not exist' });
            return;
          }
          updates.categoryId = body.categoryId;
        } else {
          res.status(400).json({ error: 'Invalid category id' });
          return;
        }
      }

      if (body.dueDate !== undefined) {
        if (body.dueDate === null || body.dueDate === '') {
          updates.dueDate = null;
        } else if (typeof body.dueDate === 'string' && isValidIsoDate(body.dueDate)) {
          updates.dueDate = body.dueDate;
        } else {
          res.status(400).json({ error: 'Due date must be a valid YYYY-MM-DD date' });
          return;
        }
      }

      const updated = updateTodo(id, updates);
      if (!updated) {
        res.status(404).json({ error: 'Task not found' });
        return;
      }

      res.json({ todo: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update task' });
    }
  });

  app.delete('/api/todos/:id', (req, res) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid task id' });
        return;
      }

      const deleted = deleteTodo(id);
      if (!deleted) {
        res.status(404).json({ error: 'Task not found' });
        return;
      }

      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete task' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
