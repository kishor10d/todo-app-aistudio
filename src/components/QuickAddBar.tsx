import { Calendar, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Category, CreateTodoPayload, Priority } from '../types';
import { PRIORITY_META, PriorityIcon } from './PriorityIndicator';

interface QuickAddBarProps {
  categories: Category[];
  defaultCategoryId: number | null;
  defaultPriority: Priority;
  onAddTodo: (payload: CreateTodoPayload) => Promise<void>;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function QuickAddBar({
  categories,
  defaultCategoryId,
  defaultPriority,
  onAddTodo,
  inputRef,
}: QuickAddBarProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>(defaultPriority);
  const [categoryId, setCategoryId] = useState<string>(
    defaultCategoryId ? String(defaultCategoryId) : ''
  );
  const [dueDate, setDueDate] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!title.trim()) {
      setCategoryId(defaultCategoryId ? String(defaultCategoryId) : '');
    }
  }, [defaultCategoryId, title]);

  useEffect(() => {
    if (!title.trim()) {
      setPriority(defaultPriority);
    }
  }, [defaultPriority, title]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Enter a task title before adding.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onAddTodo({
        title: trimmedTitle,
        notes: notes.trim(),
        priority,
        categoryId: categoryId ? Number(categoryId) : null,
        dueDate: dueDate || null,
      });
      setTitle('');
      setNotes('');
      setDueDate('');
      setShowNotes(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <label htmlFor="quick-add-title" className="sr-only">
            New task title
          </label>
          <input
            ref={inputRef}
            id="quick-add-title"
            type="text"
            maxLength={160}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Add a task, e.g. Review API schema with backend team"
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:tracking-[0.01em] dark:placeholder:text-slate-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitting ? 'Adding...' : 'Add Task'}</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
            role="radiogroup"
            aria-label="Priority level"
          >
            {(['high', 'medium', 'low'] as const).map((level) => {
              const selected = priority === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPriority(level)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    selected
                      ? PRIORITY_META[level].activeTabClass
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <PriorityIcon priority={level} className="h-3.5 w-3.5 shrink-0" />
                  <span>{PRIORITY_META[level].label}</span>
                </button>
              );
            })}
          </div>

          <label htmlFor="quick-add-category" className="sr-only">
            Category
          </label>
          <select
            id="quick-add-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-blue-400"
          >
            <option value="">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>

          <label
            htmlFor="quick-add-due-date"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-600 focus-within:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:focus-within:border-blue-400"
          >
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              id="quick-add-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Due date"
              className="bg-transparent font-mono text-xs text-slate-700 tabular-nums focus:outline-none dark:text-slate-200"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowNotes((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {showNotes ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide notes</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add notes</span>
            </>
          )}
        </button>
      </div>

      {showNotes && (
        <div className="mt-3">
          <label htmlFor="quick-add-notes" className="sr-only">
            Task notes
          </label>
          <textarea
            id="quick-add-notes"
            rows={2}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional context, checklist details, or links..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:bg-slate-900"
          />
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
