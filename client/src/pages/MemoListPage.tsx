import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Memo, Pagination as PaginationType } from '../types';
import SearchBar from '../components/SearchBar';
import MemoCard from '../components/MemoCard';
import Pagination from '../components/Pagination';
import './MemoListPage.css';

export default function MemoListPage() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMemos = useCallback(async (page: number, searchQuery: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMemos({ page, limit: 20, search: searchQuery || undefined });
      setMemos(data.memos);
      setPagination(data.pagination);
    } catch (err: any) {
      setError(err.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMemos(1, search);
  }, [search, fetchMemos]);

  const handlePageChange = (page: number) => {
    fetchMemos(page, search);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
  };

  return (
    <div className="memo-list-page">
      <div className="memo-list-header">
        <h1 className="page-title">我的备忘录</h1>
        <Link to="/memos/new" className="btn-new-memo">
          + 新建备忘录
        </Link>
      </div>

      <div className="memo-list-toolbar">
        <SearchBar value={search} onChange={handleSearchChange} />
        <span className="memo-count">
          共 {pagination.total} 条
        </span>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">加载中...</div>
      ) : memos.length === 0 ? (
        <div className="memo-empty">
          <p className="memo-empty-text">
            {search ? '没有找到匹配的备忘录' : '还没有备忘录，点击上方按钮创建一条吧'}
          </p>
        </div>
      ) : (
        <>
          <div className="memo-grid">
            {memos.map((memo) => (
              <MemoCard key={memo.id} memo={memo} />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}
