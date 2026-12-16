export type Priority = 'high' | 'medium' | 'low';

export type CategoryColor = 'slate' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';

export type StatusFilter = 'all' | 'active' | 'completed';

export type SortOrder = 'priority' | 'due_date' | 'newest';

export type ThemeMode = 'light' | 'dark';

export interface Category {
  id: number;
  name: string;
  color: CategoryColor;
  createdAt: string;
  totalCount: number;
  activeCount: number;
}

export interface Todo {
  id: number;
  title: string;
  notes: string;
  completed: boolean;
  priority: Priority;
  categoryId: number | null;
  categoryName: string | null;
  categoryColor: CategoryColor | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoSummary {
  total: number;
  active: number;
  completed: number;
  byPriority: {
    high: number;
    medium: number;
    low: number;
  };
}
