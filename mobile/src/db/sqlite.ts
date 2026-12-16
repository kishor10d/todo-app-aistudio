import * as SQLite from 'expo-sqlite';
import type {
  Category,
  CategoryColor,
  Priority,
  SortOrder,
  StatusFilter,
  Todo,
  TodoSummary,
} from '../types';

const db = SQLite.openDatabaseSync('cadence.db');

let initialized = false;

export function initializeDatabase(): void {
  if (initialized) {
    return;
  }

  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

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

  const seededRow = db.getFirstSync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    ['seeded']
  );

  if (!seededRow) {
    const countRow = db.getFirstSync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM categories'
    );

    if (!countRow || countRow.count === 0) {
      db.withTransactionSync(() => {
        const work = db.runSync(
          'INSERT INTO categories (name, color) VALUES (?, ?)',
          ['Work', 'blue']
        );
        const personal = db.runSync(
          'INSERT INTO categories (name, color) VALUES (?, ?)',
          ['Personal', 'emerald']
        );
        const design = db.runSync(
          'INSERT INTO categories (name, color) VALUES (?, ?)',
          ['Design', 'violet']
        );
        const errands = db.runSync(
          'INSERT INTO categories (name, color) VALUES (?, ?)',
          ['Errands', 'amber']
        );

        const formatOffset = (days: number): string => {
          const d = new Date();
          d.setDate(d.getDate() + days);
          return d.toISOString().slice(0, 10);
        };

        db.runSync(
          'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
          [
            'Finalize Q3 product roadmap review',
            'Align milestone dates with engineering leads before standup.',
            0,
            'high',
            work.lastInsertRowId,
            formatOffset(1),
          ]
        );
        db.runSync(
          'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
          [
            'Audit dark mode surface contrast on Android',
            'Verify text and focus rings across task cards and bottom sheets.',
            0,
            'high',
            design.lastInsertRowId,
            formatOffset(2),
          ]
        );
        db.runSync(
          'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
          [
            'Prepare weekly sprint triage notes',
            'Group unresolved backlog items by priority.',
            0,
            'medium',
            work.lastInsertRowId,
            formatOffset(3),
          ]
        );
        db.runSync(
          'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
          [
            'Pick up replacement espresso filter baskets',
            'Hardware shop near 4th Street.',
            0,
            'low',
            errands.lastInsertRowId,
            formatOffset(5),
          ]
        );
        db.runSync(
          'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
          ['Book annual dental checkup', '', 0, 'medium', personal.lastInsertRowId, null]
        );
        db.runSync(
          'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, ?, ?, ?, ?)',
          [
            'Archive completed release checklist',
            'Moved sign-off notes into shared team folder.',
            1,
            'low',
            work.lastInsertRowId,
            formatOffset(-1),
          ]
        );

        db.runSync('INSERT INTO app_meta (key, value) VALUES (?, ?)', ['seeded', '1']);
      });
    } else {
      db.runSync('INSERT INTO app_meta (key, value) VALUES (?, ?)', ['seeded', '1']);
    }
  }

  initialized = true;
}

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

function mapTodo(row: TodoRow): Todo {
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

function mapCategory(row: CategoryRow): Category {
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
  initializeDatabase();
  const rows = db.getAllSync<CategoryRow>(`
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
  `);
  return rows.map(mapCategory);
}

export function createCategory(name: string, color: CategoryColor): void {
  initializeDatabase();
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 40) {
    throw new Error('Category name must be between 1 and 40 characters.');
  }
  db.runSync('INSERT INTO categories (name, color) VALUES (?, ?)', [trimmed, color]);
}

export function deleteCategory(id: number): void {
  initializeDatabase();
  db.runSync('DELETE FROM categories WHERE id = ?', [id]);
}

export function getTodoSummary(): TodoSummary {
  initializeDatabase();
  const row = db.getFirstSync<{
    total: number;
    active: number;
    completed: number;
    high_active: number;
    medium_active: number;
    low_active: number;
  }>(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END), 0) AS active,
      COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed,
      COALESCE(SUM(CASE WHEN completed = 0 AND priority = 'high' THEN 1 ELSE 0 END), 0) AS high_active,
      COALESCE(SUM(CASE WHEN completed = 0 AND priority = 'medium' THEN 1 ELSE 0 END), 0) AS medium_active,
      COALESCE(SUM(CASE WHEN completed = 0 AND priority = 'low' THEN 1 ELSE 0 END), 0) AS low_active
    FROM todos
  `);

  if (!row) {
    return {
      total: 0,
      active: 0,
      completed: 0,
      byPriority: { high: 0, medium: 0, low: 0 },
    };
  }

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

const ORDER_BY_MAP: Record<SortOrder, string> = {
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

export function listTodos(filters: {
  status: StatusFilter;
  categoryId: number | 'uncategorized' | null;
  priority: Priority | null;
  search: string;
  sort: SortOrder;
}): Todo[] {
  initializeDatabase();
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

  if (filters.search.trim().length > 0) {
    conditions.push('(t.title LIKE ? OR t.notes LIKE ?)');
    const q = `%${filters.search.trim()}%`;
    params.push(q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = ORDER_BY_MAP[filters.sort];

  const rows = db.getAllSync<TodoRow>(
    `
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
    `,
    params
  );

  return rows.map(mapTodo);
}

export function createTodo(input: {
  title: string;
  notes: string;
  priority: Priority;
  categoryId: number | null;
  dueDate: string | null;
}): void {
  initializeDatabase();
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle || trimmedTitle.length > 160) {
    throw new Error('Task title must be between 1 and 160 characters.');
  }
  db.runSync(
    'INSERT INTO todos (title, notes, completed, priority, category_id, due_date) VALUES (?, ?, 0, ?, ?, ?)',
    [trimmedTitle, input.notes.trim(), input.priority, input.categoryId, input.dueDate]
  );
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
): void {
  initializeDatabase();
  const existing = db.getFirstSync<TodoRow>(
    `
      SELECT
        t.id, t.title, t.notes, t.completed, t.priority, t.category_id,
        c.name AS category_name, c.color AS category_color,
        t.due_date, t.created_at, t.updated_at
      FROM todos t
      LEFT JOIN categories c ON c.id = t.category_id
      WHERE t.id = ?
    `,
    [id]
  );

  if (!existing) {
    return;
  }

  const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
  const nextNotes = updates.notes !== undefined ? updates.notes.trim() : existing.notes;
  const nextCompleted =
    updates.completed !== undefined ? (updates.completed ? 1 : 0) : existing.completed;
  const nextPriority = updates.priority !== undefined ? updates.priority : existing.priority;
  const nextCategoryId =
    updates.categoryId !== undefined ? updates.categoryId : existing.category_id;
  const nextDueDate = updates.dueDate !== undefined ? updates.dueDate : existing.due_date;

  db.runSync(
    `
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
    `,
    [nextTitle, nextNotes, nextCompleted, nextPriority, nextCategoryId, nextDueDate, id]
  );
}

export function deleteTodo(id: number): void {
  initializeDatabase();
  db.runSync('DELETE FROM todos WHERE id = ?', [id]);
}

export function clearCompletedTodos(): void {
  initializeDatabase();
  db.runSync('DELETE FROM todos WHERE completed = 1');
}
