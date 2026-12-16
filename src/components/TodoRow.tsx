import { Calendar, Check, Pencil, Trash2 } from 'lucide-react';
import type { Todo } from '../types';
import { CATEGORY_SWATCH_CLASS, PriorityIndicator } from './PriorityIndicator';

interface TodoRowProps {
  todo: Todo;
  todayIso: string;
  onToggleComplete: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (id: number) => void;
}

function formatDueDate(isoDate: string, todayIso: string, completed: boolean): {
  label: string;
  overdue: boolean;
} {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formatted = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (!completed && isoDate < todayIso) {
    return { label: `Overdue · ${formatted}`, overdue: true };
  }
  if (isoDate === todayIso) {
    return { label: 'Today', overdue: false };
  }
  return { label: formatted, overdue: false };
}

export function TodoRow({
  todo,
  todayIso,
  onToggleComplete,
  onEdit,
  onDelete,
}: TodoRowProps) {
  const dueInfo = todo.dueDate
    ? formatDueDate(todo.dueDate, todayIso, todo.completed)
    : null;

  return (
    <div className="group flex items-start gap-2 px-4 py-3 transition-colors duration-150 hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
      <button
        type="button"
        onClick={() => onToggleComplete(todo)}
        aria-label={
          todo.completed
            ? `Mark "${todo.title}" as active`
            : `Mark "${todo.title}" as completed`
        }
        aria-pressed={todo.completed}
        className="-ml-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150 ${
            todo.completed
              ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
              : 'border-slate-300 bg-white group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-950 dark:group-hover:border-slate-500'
          }`}
        >
          {todo.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
        </span>
      </button>

      <div className="min-w-0 flex-1 py-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p
            className={`text-sm font-medium leading-snug break-words dark:tracking-[0.01em] ${
              todo.completed
                ? 'text-slate-400 line-through dark:text-slate-500'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {todo.title}
          </p>
        </div>

        {todo.notes && (
          <p
            className={`mt-1 text-xs leading-relaxed break-words dark:tracking-[0.01em] ${
              todo.completed
                ? 'text-slate-400 dark:text-slate-600'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {todo.notes}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <PriorityIndicator priority={todo.priority} />

          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>

          {todo.categoryName && todo.categoryColor ? (
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className={`h-2 w-2 shrink-0 rounded-xs ${CATEGORY_SWATCH_CLASS[todo.categoryColor]}`}
                aria-hidden="true"
              />
              <span>{todo.categoryName}</span>
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500">Uncategorized</span>
          )}

          {dueInfo && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  dueInfo.overdue
                    ? 'font-medium text-red-600 dark:text-red-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{dueInfo.label}</span>
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 pt-0.5 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(todo)}
          aria-label={`Edit "${todo.title}"`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(todo.id)}
          aria-label={`Delete "${todo.title}"`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-500 dark:hover:bg-red-950/50 dark:hover:text-red-400"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
