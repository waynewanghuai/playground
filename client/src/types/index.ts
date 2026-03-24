export interface User {
  id: number;
  username: string;
}

export interface Memo {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface AuthData {
  user: User;
  token: string;
}

export interface MemoListData {
  memos: Memo[];
  pagination: Pagination;
}

export interface MemoData {
  memo: Memo;
}

export interface DeleteData {
  message: string;
}
