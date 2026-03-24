import type { AuthData, MemoListData, MemoData, DeleteData } from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
  code: string;

  constructor(error: { code: string; message: string }) {
    super(error.message);
    this.code = error.code;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('token');
  const res = await fetch(API_BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  const data = await res.json();

  if (!data.success) {
    throw new ApiError(data.error);
  }

  return data.data as T;
}

export const api = {
  register: (username: string, password: string) =>
    request<AuthData>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    request<AuthData>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getMemos: (params: { page?: number; limit?: number; search?: string }) => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    return request<MemoListData>(`/memos?${query.toString()}`);
  },

  getMemo: (id: number) => request<MemoData>(`/memos/${id}`),

  createMemo: (title: string, content: string) =>
    request<MemoData>('/memos', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    }),

  updateMemo: (id: number, title: string, content: string) =>
    request<MemoData>(`/memos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, content }),
    }),

  deleteMemo: (id: number) =>
    request<DeleteData>(`/memos/${id}`, {
      method: 'DELETE',
    }),
};
