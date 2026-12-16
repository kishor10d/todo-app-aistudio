import {
  CheckCircle2,
  Circle,
  Folder,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Category, CategoryColor, Priority, TodoSummary } from '../types';
import {
  CATEGORY_SWATCH_CLASS,
  PRIORITY_META,
  PriorityIcon,
} from './PriorityIndicator';

interface SidebarProps {
  statusFilter: 'all' | 'active' | 'completed';
  onStatusChange: (status: 'all' | 'active' | 'completed') => void;
  priorityFilter: Priority | null;
  onPriorityChange: (priority: Priority | null) => void;
  categoryFilter: number | 'uncategorized' | null;
  onCategoryChange: (categoryId: number | 'uncategorized' | null) => void;
  categories: Category[];
  summary: TodoSummary;
  onCreateCategory: (name: string, color: CategoryColor) => Promise<void>;
  onDeleteCategory: (id: number) => Promise<void>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const COLOR_OPTIONS: Array<{ value: CategoryColor; label: string }> = [
  { value: 'blue', label: 'Blue' },
  { value: 'emerald', label: 'Emerald' },
  { value: 'violet', label: 'Violet' },
  { value: 'amber', label: 'Amber' },
  { value: 'rose', label: 'Rose' },
  { value: 'slate', label: 'Slate' },
];

export function Sidebar({
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  categoryFilter,
  onCategoryChange,
  categories,
  summary,
  onCreateCategory,
  onDeleteCategory,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [addingCategory, setAddingCategory] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState<CategoryColor>('blue');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    const trimmed = categoryName.trim();
    if (!trimmed) {
      setFormError('Enter a category name');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onCreateCategory(trimmed, categoryColor);
      setCategoryName('');
      setCategoryColor('blue');
      setAddingCategory(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add category');
    } finally {
      setSubmitting(false);
    }
  }

  const navItemClass = (active: boolean) =>
    `group flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
      active
        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
    }`;

  const content = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
          Cadence
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <section aria-label="Task views">
          <p className="mb-2 px-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
            Views
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onStatusChange('all');
                onCloseMobile();
              }}
              className={navItemClass(statusFilter === 'all')}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>All Tasks</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {summary.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onStatusChange('active');
                onCloseMobile();
              }}
              className={navItemClass(statusFilter === 'active')}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Active</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {summary.active}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onStatusChange('completed');
                onCloseMobile();
              }}
              className={navItemClass(statusFilter === 'completed')}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Completed</span>
              </span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {summary.completed}
              </span>
            </button>
          </div>
        </section>

        <section aria-label="Priority filters">
          <div className="mb-2 flex items-center justify-between px-3">
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              Priority
            </p>
            {priorityFilter && (
              <button
                type="button"
                onClick={() => onPriorityChange(null)}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Reset
              </button>
            )}
          </div>
          <div className="space-y-1">
            {(['high', 'medium', 'low'] as const).map((level) => {
              const isActive = priorityFilter === level;
              const count = summary.byPriority[level];
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    onPriorityChange(isActive ? null : level);
                    onCloseMobile();
                  }}
                  className={navItemClass(isActive)}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <PriorityIcon
                      priority={level}
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? '' : PRIORITY_META[level].textClass
                      }`}
                    />
                    <span>{PRIORITY_META[level].label}</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums opacity-75">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label="Categories">
          <div className="mb-2 flex items-center justify-between px-3">
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              Categories
            </p>
            <button
              type="button"
              onClick={() => {
                setAddingCategory((prev) => !prev);
                setFormError(null);
              }}
              aria-label={addingCategory ? 'Cancel new category' : 'Add category'}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>

          {addingCategory && (
            <form
              onSubmit={handleAddCategory}
              className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <label htmlFor="new-category-name" className="sr-only">
                Category name
              </label>
              <input
                id="new-category-name"
                type="text"
                maxLength={40}
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Category name"
                autoFocus
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
              />
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Category color">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategoryColor(opt.value)}
                      aria-label={opt.label}
                      aria-checked={categoryColor === opt.value}
                      role="radio"
                      className={`flex h-6 w-6 items-center justify-center rounded-md transition-transform ${
                        categoryColor === opt.value
                          ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-slate-100 dark:ring-offset-slate-950'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-xs ${CATEGORY_SWATCH_CLASS[opt.value]}`}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
                >
                  {submitting ? 'Saving' : 'Save'}
                </button>
              </div>
              {formError && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400" role="alert">
                  {formError}
                </p>
              )}
            </form>
          )}

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onCategoryChange(null);
                onCloseMobile();
              }}
              className={navItemClass(categoryFilter === null)}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Folder className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>All Categories</span>
              </span>
            </button>

            {categories.map((cat) => {
              const isActive = categoryFilter === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`group flex items-center rounded-lg transition-colors duration-150 ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onCategoryChange(isActive ? null : cat.id);
                      onCloseMobile();
                    }}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-xs ${CATEGORY_SWATCH_CLASS[cat.color]}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums opacity-75">
                      {cat.activeCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteCategory(cat.id)}
                    aria-label={`Delete category ${cat.name}`}
                    title={`Delete ${cat.name}`}
                    className={`mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 ${
                      isActive
                        ? 'text-slate-300 hover:bg-slate-800 hover:text-white dark:text-slate-600 dark:hover:bg-slate-200 dark:hover:text-slate-950'
                        : 'text-slate-400 hover:bg-slate-200 hover:text-red-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-red-400'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                onCategoryChange(
                  categoryFilter === 'uncategorized' ? null : 'uncategorized'
                );
                onCloseMobile();
              }}
              className={navItemClass(categoryFilter === 'uncategorized')}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-xs border border-slate-400 dark:border-slate-500"
                  aria-hidden="true"
                />
                <span>Uncategorized</span>
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
