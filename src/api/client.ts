import type {
  Category,
  CreateCategoryPayload,
  CreateTodoPayload,
  Priority,
  Todo,
  TodoSummary,
  UpdateTodoPayload,
} from '../types';

export interface TodosResponse {
  todos: Todo[];
  summary: TodoSummary;
  categories: Category[];
}

export interface TodoQueryParams {
  status?: 'all' | 'active' | 'completed';
  categoryId?: number | 'uncategorized' | null;
  priority?: Priority | null;
  q?: string;
  sort?: 'priority' | 'due_date' | 'newest';
}

async function request<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = (await response.json().catch(() => null)) as
    | ({ error?: string } & T)
    | null;

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data as T;
}

export function fetchTodos(params: TodoQueryParams = {}): Promise<TodosResponse> {
  const search = new URLSearchParams();
  if (params.status && params.status !== 'all') {
    search.set('status', params.status);
  }
  if (params.categoryId !== undefined && params.categoryId !== null) {
    search.set('categoryId', String(params.categoryId));
  }
  if (params.priority) {
    search.set('priority', params.priority);
  }
  if (params.q && params.q.trim().length > 0) {
    search.set('q', params.q.trim());
  }
  if (params.sort) {
    search.set('sort', params.sort);
  }

  const query = search.toString();
  return request<TodosResponse>(query ? `/api/todos?${query}` : '/api/todos');
}

export function createTodoRequest(payload: CreateTodoPayload): Promise<{ todo: Todo }> {
  return request<{ todo: Todo }>('/api/todos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTodoRequest(
  id: number,
  payload: UpdateTodoPayload
): Promise<{ todo: Todo }> {
  return request<{ todo: Todo }>(`/api/todos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteTodoRequest(id: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/api/todos/${id}`, {
    method: 'DELETE',
  });
}

export function clearCompletedRequest(): Promise<{ removed: number }> {
  return request<{ removed: number }>('/api/todos/completed', {
    method: 'DELETE',
  });
}

export function createCategoryRequest(
  payload: CreateCategoryPayload
): Promise<{ category: Category }> {
  return request<{ category: Category }>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteCategoryRequest(id: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}
