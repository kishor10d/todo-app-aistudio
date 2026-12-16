import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import type { CategoryColor, Priority } from '../types';

export const PRIORITY_META: Record<
  Priority,
  {
    label: string;
    textClass: string;
    activeTabClass: string;
  }
> = {
  high: {
    label: 'High',
    textClass: 'text-red-600 dark:text-red-400',
    activeTabClass:
      'bg-white text-red-700 shadow-xs dark:bg-slate-800 dark:text-red-400',
  },
  medium: {
    label: 'Medium',
    textClass: 'text-amber-600 dark:text-amber-400',
    activeTabClass:
      'bg-white text-amber-700 shadow-xs dark:bg-slate-800 dark:text-amber-400',
  },
  low: {
    label: 'Low',
    textClass: 'text-slate-500 dark:text-slate-400',
    activeTabClass:
      'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100',
  },
};

export const CATEGORY_SWATCH_CLASS: Record<CategoryColor, string> = {
  slate: 'bg-slate-500 dark:bg-slate-400',
  blue: 'bg-blue-600 dark:bg-blue-400',
  emerald: 'bg-emerald-600 dark:bg-emerald-400',
  amber: 'bg-amber-600 dark:bg-amber-400',
  rose: 'bg-rose-600 dark:bg-rose-400',
  violet: 'bg-violet-600 dark:bg-violet-400',
};

export function PriorityIcon({
  priority,
  className = 'h-3.5 w-3.5',
}: {
  priority: Priority;
  className?: string;
}) {
  if (priority === 'high') {
    return <ArrowUp className={className} aria-hidden="true" />;
  }
  if (priority === 'medium') {
    return <Minus className={className} aria-hidden="true" />;
  }
  return <ArrowDown className={className} aria-hidden="true" />;
}

export function PriorityIndicator({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${meta.textClass}`}
    >
      <PriorityIcon priority={priority} className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
