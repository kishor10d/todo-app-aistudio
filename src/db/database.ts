import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Category,
  CategoryColor,
  Priority,
  Todo,
  TodoSummary,
} from '../types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'todos.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL COLLATE NOCASE UNIQUE,
    color TEXT NOT NULL DEFAULT 'slate' CHECK (color IN ('slate', 'blue', 'emerald', 'amber', 'rose', 'violet')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    due_date TEXT DEFAULT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_todos_completed ON todos(completed);
  CREATE INDEX IF NOT EXISTS idx_todos_priority ON todos(priority);
  CREATE INDEX IF NOT EXISTS idx_todos_category ON todos(category_id);
`);

function seedInitialData(): void {
  const alreadySeeded = db
    .prepare('SELECT value FROM app_meta WHERE key = ?')
    .get('seeded') as { value: string } | undefined;

  if (alreadySeeded) {
    return;
  }

  const categoryCount = db
    .prepare('SELECT COUNT(*) AS count FROM categories')
    .get() as { count: number };

  if (categoryCount.count === 0) {
    const insertCategory = db.prepare(
      'INSERT INTO categories (name, color) VALUES (?, ?)'
    );
    const insertTodo = db.prepare(
      'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)'
    );

    const runSeed = db.transaction(() => {
      const workId = Number(insertCategory.run('Work', 'blue').lastInsertRowid);
      const personalId = Number(insertCategory.run('Personal', 'emerald').lastInsertRowid);
      const designId = Number(insertCategory.run('Design', 'violet').lastInsertRowid);
      const errandsId = Number(insertCategory.run('Errands', 'amber').lastInsertRowid);

      const today = new Date();
      const formatOffset = (days: number): string => {
        const d = new Date(today);
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };

      insertTodo.run(
        'Finalize Q3 product roadmap review',
        'Align milestone dates with engineering leads before Thursday standup.',
        0,
        'high',
        workId,
        formatOffset(1)
      );
      insertTodo.run(
        'Audit dark mode surface contrast across modals',
        'Verify form inputs and focus rings meet 4.5:1 contrast in slate-900.',
        0,
        'high',
        designId,
        formatOffset(2)
      );
      insertTodo.run(
        'Prepare weekly sprint triage notes',
        'Group unresolved backlog items by priority and owner.',
        0,
        'medium',
        workId,
        formatOffset(3)
      );
      insertTodo.run(
        'Pick up replacement espresso filter baskets',
        'Check hardware shop near 4th Street on the way home.',
        0,
        'low',
        errandsId,
        formatOffset(5)
      );
      insertTodo.run(
        'Book annual dental checkup',
        '',
        0,
        'medium',
        personalId,
        null
      );
      insertTodo.run(
        'Archive completed release checklist',
        'Moved sign-off notes into shared team folder.',
        1,
        'low',
        workId,
        formatOffset(-1)
      );

      db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run('seeded', '1');
    });

    runSeed();
  } else {
    db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run('seeded', '1');
  }
}

seedInitialData();

interface TodoRow {
  id: number;
  title: string;
  notes: string;
  completed: number;
  priority: Priority;
  category_id: number | null;
  category_name: string | null;
  category_color: CategoryColor | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

interface CategoryRow {
  id: number;
  name: string;
  color: CategoryColor;
  created_at: string;
  total_count: number;
  active_count: number;
}

function mapTodoRow(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    completed: row.completed === 1,
    priority: row.priority,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.created_at,
    totalCount: row.total_count,
    activeCount: row.active_count,
  };
}

export function listCategories(): Category[] {
  const rows = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.color,
        c.created_at,
        COUNT(t.id) AS total_count,
        COALESCE(SUM(CASE WHEN t.completed = 0 THEN 1 ELSE 0 END), 0) AS active_count
      FROM categories c
      LEFT JOIN todos t ON t.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name COLLATE NOCASE ASC
    `)
    .all() as CategoryRow[];

  return rows.map(mapCategoryRow);
}

export function getCategoryById(id: number): Category | null {
  const row = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.color,
        c.created_at,
        COUNT(t.id) AS total_count,
        COALESCE(SUM(CASE WHEN t.completed = 0 THEN 1 ELSE 0 END), 0) AS active_count
      FROM categories c
      LEFT JOIN todos t ON t.category_id = c.id
      WHERE c.id = ?
      GROUP BY c.id
    `)
    .get(id) as CategoryRow | undefined;

  return row ? mapCategoryRow(row) : null;
}

export function createCategory(name: string, color: CategoryColor): Category {
  const result = db
    .prepare('INSERT INTO categories (name, color) VALUES (?, ?)')
    .run(name, color);

  const created = getCategoryById(Number(result.lastInsertRowid));
  if (!created) {
    throw new Error('Failed to load newly created category');
  }
  return created;
}

export function deleteCategory(id: number): boolean {
  const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  return result.changes > 0;
}

export function getTodoSummary(): TodoSummary {
  const row = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END), 0) AS active,
        COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed,
        COALESCE(SUM(CASE WHEN completed = 0 AND priority = 'high' THEN 1 ELSE 0 END), 0) AS high_active,
        COALESCE(SUM(CASE WHEN completed = 0 AND priority = 'medium' THEN 1 ELSE 0 END), 0) AS medium_active,
        COALESCE(SUM(CASE WHEN completed = 0 AND priority = 'low' THEN 1 ELSE 0 END), 0) AS low_active
      FROM todos
    `)
    .get() as {
      total: number;
      active: number;
      completed: number;
      high_active: number;
      medium_active: number;
      low_active: number;
    };

  return {
    total: row.total,
    active: row.active,
    completed: row.completed,
    byPriority: {
      high: row.high_active,
      medium: row.medium_active,
      low: row.low_active,
    },
  };
}

export interface TodoFilters {
  status?: 'all' | 'active' | 'completed';
  categoryId?: number | 'uncategorized' | null;
  priority?: Priority | null;
  search?: string;
  sort?: 'priority' | 'due_date' | 'newest';
}

const ORDER_BY_CLAUSES: Record<'priority' | 'due_date' | 'newest', string> = {
  priority: `
    t.completed ASC,
    CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC,
    CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END ASC,
    t.due_date ASC,
    t.id DESC
  `,
  due_date: `
    t.completed ASC,
    CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END ASC,
    t.due_date ASC,
    CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC,
    t.id DESC
  `,
  newest: `
    t.completed ASC,
    t.id DESC
  `,
};

export function listTodos(filters: TodoFilters = {}): Todo[] {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters.status === 'active') {
    conditions.push('t.completed = 0');
  } else if (filters.status === 'completed') {
    conditions.push('t.completed = 1');
  }

  if (filters.categoryId === 'uncategorized') {
    conditions.push('t.category_id IS NULL');
  } else if (typeof filters.categoryId === 'number') {
    conditions.push('t.category_id = ?');
    params.push(filters.categoryId);
  }

  if (filters.priority) {
    conditions.push('t.priority = ?');
    params.push(filters.priority);
  }

  if (filters.search && filters.search.trim().length > 0) {
    conditions.push('(t.title LIKE ? OR t.notes LIKE ?)');
    const pattern = `%${filters.search.trim()}%`;
    params.push(pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = ORDER_BY_CLAUSES[filters.sort ?? 'priority'];

  const rows = db
    .prepare(`
      SELECT
        t.id,
        t.title,
        t.notes,
        t.completed,
        t.priority,
        t.category_id,
        c.name AS category_name,
        c.color AS category_color,
        t.due_date,
        t.created_at,
        t.updated_at
      FROM todos t
      LEFT JOIN categories c ON c.id = t.category_id
      ${whereClause}
      ORDER BY ${orderBy}
    `)
    .all(...params) as TodoRow[];

  return rows.map(mapTodoRow);
}

export function getTodoById(id: number): Todo | null {
  const row = db
    .prepare(`
      SELECT
        t.id,
        t.title,
        t.notes,
        t.completed,
        t.priority,
        t.category_id,
        c.name AS category_name,
        c.color AS category_color,
        t.due_date,
        t.created_at,
        t.updated_at
      FROM todos t
      LEFT JOIN categories c ON c.id = t.category_id
      WHERE t.id = ?
    `)
    .get(id) as TodoRow | undefined;

  return row ? mapTodoRow(row) : null;
}

export function createTodo(input: {
  title: string;
  notes: string;
  priority: Priority;
  categoryId: number | null;
  dueDate: string | null;
}): Todo {
  const result = db
    .prepare(`
      INSERT INTO todos (title, notes, completed, priority, category_id, due_date)
      VALUES (?, ?, 0, ?, ?, ?)
    `)
    .run(input.title, input.notes, input.priority, input.categoryId, input.dueDate);

  const created = getTodoById(Number(result.lastInsertRowid));
  if (!created) {
    throw new Error('Failed to load newly created todo');
  }
  return created;
}

export function updateTodo(
  id: number,
  updates: {
    title?: string;
    notes?: string;
    completed?: boolean;
    priority?: Priority;
    categoryId?: number | null;
    dueDate?: string | null;
  }
): Todo | null {
  const existing = getTodoById(id);
  if (!existing) {
    return null;
  }

  const nextTitle = updates.title !== undefined ? updates.title : existing.title;
  const nextNotes = updates.notes !== undefined ? updates.notes : existing.notes;
  const nextCompleted =
    updates.completed !== undefined ? (updates.completed ? 1 : 0) : existing.completed ? 1 : 0;
  const nextPriority = updates.priority !== undefined ? updates.priority : existing.priority;
  const nextCategoryId =
    updates.categoryId !== undefined ? updates.categoryId : existing.categoryId;
  const nextDueDate = updates.dueDate !== undefined ? updates.dueDate : existing.dueDate;

  db.prepare(`
    UPDATE todos
    SET
      title = ?,
      notes = ?,
      completed = ?,
      priority = ?,
      category_id = ?,
      due_date = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(nextTitle, nextNotes, nextCompleted, nextPriority, nextCategoryId, nextDueDate, id);

  return getTodoById(id);
}

export function deleteTodo(id: number): boolean {
  const result = db.prepare('DELETE FROM todos WHERE id = ?').run(id);
  return result.changes > 0;
}

export function clearCompletedTodos(): number {
  const result = db.prepare('DELETE FROM todos WHERE completed = 1').run();
  return result.changes;
}
