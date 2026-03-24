import { Request } from 'express';

export interface User {
  id: number;
  username: string;
  password: string;
  created_at: string;
}

export interface Memo {
  id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface JwtPayload {
  userId: number;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MemoListData {
  memos: Omit<Memo, 'user_id'>[];
  pagination: PaginationInfo;
}

export interface AuthData {
  user: {
    id: number;
    username: string;
  };
  token: string;
}
