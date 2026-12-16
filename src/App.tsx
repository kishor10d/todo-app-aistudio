import {
  AlertCircle,
  ArrowUpDown,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearCompletedRequest,
  createCategoryRequest,
  createTodoRequest,
  deleteCategoryRequest,
  deleteTodoRequest,
  fetchTodos,
  updateTodoRequest,
} from './api/client';
import { EditTodoModal } from './components/EditTodoModal';
import { PRIORITY_META } from './components/PriorityIndicator';
import { QuickAddBar } from './components/QuickAddBar';
import { Sidebar } from './components/Sidebar';
import { TodoRow } from './components/TodoRow';
import type {
  Category,
  CategoryColor,
  CreateTodoPayload,
  Priority,
  Todo,
  TodoSummary,
  UpdateTodoPayload,
} from './types';

const EMPTY_SUMMARY: TodoSummary = {
  total: 0,
  active: 0,
  completed: 0,
  byPriority: { high: 0, medium: 0, low: 0 },
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<number | 'uncategorized' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'priority' | 'due_date' | 'newest'>('priority');

  const [todos, setTodos] = useState<Todo[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<TodoSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);
  const todayIso = useMemo(() => getTodayIso(), []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('cadence-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [darkMode]);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchTodos({
        status: statusFilter,
        priority: priorityFilter,
        categoryId: categoryFilter,
        q: searchQuery,
        sort: sortOrder,
      });
      setTodos(data.todos);
      setCategories(data.categories);
      setSummary(data.summary);
      setErrorBanner(null);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load tasks');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, categoryFilter, searchQuery, sortOrder]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddTodo(payload: CreateTodoPayload) {
    await createTodoRequest(payload);
    await loadData();
  }

  async function handleToggleComplete(todo: Todo) {
    const nextCompleted = !todo.completed;
    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, completed: nextCompleted } : item
      )
    );
    try {
      await updateTodoRequest(todo.id, { completed: nextCompleted });
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update task');
      await loadData();
    }
  }

  async function handleSaveEdit(id: number, payload: UpdateTodoPayload) {
    await updateTodoRequest(id, payload);
    await loadData();
  }

  async function handleDeleteTodo(id: number) {
    try {
      await deleteTodoRequest(id);
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete task');
    }
  }

  async function handleClearCompleted() {
    try {
      await clearCompletedRequest();
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to clear completed tasks');
    }
  }

  async function handleCreateCategory(name: string, color: CategoryColor) {
    await createCategoryRequest({ name, color });
    await loadData();
  }

  async function handleDeleteCategory(id: number) {
    try {
      await deleteCategoryRequest(id);
      if (categoryFilter === id) {
        setCategoryFilter(null);
      }
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete category');
    }
  }

  function resetAllFilters() {
    setStatusFilter('all');
    setPriorityFilter(null);
    setCategoryFilter(null);
    setSearchQuery('');
  }

  const hasActiveFilters =
    statusFilter !== 'all' ||
    priorityFilter !== null ||
    categoryFilter !== null ||
    searchQuery.trim().length > 0;

  const activeCategoryObj =
    typeof categoryFilter === 'number'
      ? categories.find((c) => c.id === categoryFilter) ?? null
      : null;

  const viewTitle = useMemo(() => {
    const statusLabel =
      statusFilter === 'active'
        ? 'Active'
        : statusFilter === 'completed'
        ? 'Completed'
        : 'All Tasks';

    if (categoryFilter === 'uncategorized') {
      return `${statusLabel} / Uncategorized`;
    }
    if (activeCategoryObj) {
      return `${statusLabel} / ${activeCategoryObj.name}`;
    }
    if (priorityFilter) {
      return `${statusLabel} / ${PRIORITY_META[priorityFilter].label} Priority`;
    }
    return statusLabel;
  }, [statusFilter, categoryFilter, activeCategoryObj, priorityFilter]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        categories={categories}
        summary={summary}
        onCreateCategory={handleCreateCategory}
        onDeleteCategory={handleDeleteCategory}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-display truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              <span className="text-slate-400 dark:text-slate-500">Tasks / </span>
              <span>{viewTitle}</span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => quickAddInputRef.current?.focus()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="space-y-5">
            {errorBanner && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorBanner}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  aria-label="Dismiss error"
                  className="rounded p-1 hover:bg-red-100 dark:hover:bg-red-900/50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <QuickAddBar
              categories={categories}
              defaultCategoryId={typeof categoryFilter === 'number' ? categoryFilter : null}
              defaultPriority={priorityFilter ?? 'medium'}
              onAddTodo={handleAddTodo}
              inputRef={quickAddInputRef}
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  aria-hidden="true"
                />
                <label htmlFor="task-search" className="sr-only">
                  Search tasks
                </label>
                <input
                  id="task-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title or notes..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="sort-select"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="whitespace-nowrap">Sort</span>
                  <select
                    id="sort-select"
                    value={sortOrder}
                    onChange={(e) =>
                      setSortOrder(e.target.value as 'priority' | 'due_date' | 'newest')
                    }
                    className="bg-transparent font-medium text-slate-900 focus:outline-none dark:text-slate-100"
                  >
                    <option value="priority" className="dark:bg-slate-900">
                      Priority
                    </option>
                    <option value="due_date" className="dark:bg-slate-900">
                      Due Date
                    </option>
                    <option value="newest" className="dark:bg-slate-900">
                      Newest
                    </option>
                  </select>
                </label>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            <section
              aria-label="Task list"
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              {loading ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {[1, 2, 3, 4].map((row) => (
                    <div key={row} className="flex items-center gap-3 px-4 py-4">
                      <div className="h-5 w-5 rounded-md bg-slate-200 dark:bg-slate-800" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-slate-800/70" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : todos.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    {hasActiveFilters
                      ? 'Adjust your search query, category, or priority filter to see other tasks.'
                      : 'Create your first task above with a priority level and category.'}
                  </p>
                  <div className="mt-5">
                    {hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Reset Filters
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => quickAddInputRef.current?.focus()}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add First Task</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {todos.map((todo) => (
                    <TodoRow
                      key={todo.id}
                      todo={todo}
                      todayIso={todayIso}
                      onToggleComplete={handleToggleComplete}
                      onEdit={setEditingTodo}
                      onDelete={handleDeleteTodo}
                    />
                  ))}
                </div>
              )}
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-mono tabular-nums">
                {summary.active} active · {summary.completed} completed
              </p>
              {summary.completed > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearCompleted()}
                  className="font-medium text-slate-600 transition-colors hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                >
                  Clear completed
                </button>
              )}
            </footer>
          </div>
        </main>
      </div>

      <EditTodoModal
        todo={editingTodo}
        categories={categories}
        onClose={() => setEditingTodo(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
