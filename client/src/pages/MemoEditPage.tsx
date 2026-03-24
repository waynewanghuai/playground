import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Memo } from '../types';
import MemoForm from '../components/MemoForm';

export default function MemoEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [memo, setMemo] = useState<Memo | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMemo = async () => {
      if (!id) return;
      try {
        const data = await api.getMemo(Number(id));
        setMemo(data.memo);
      } catch (err: any) {
        setError(err.message || '加载失败');
      } finally {
        setLoading(false);
      }
    };
    fetchMemo();
  }, [id]);

  const handleSubmit = async (title: string, content: string) => {
    if (!id) return;
    setSubmitting(true);
    try {
      await api.updateMemo(Number(id), title, content);
      navigate(`/memos/${id}`, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  if (error || !memo) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 20px', color: '#666' }}>
        <p style={{ marginBottom: 16 }}>{error || '备忘录不存在'}</p>
        <Link to="/memos" style={{ color: '#1976d2' }}>返回列表</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ marginBottom: 16 }}>
        <Link to={`/memos/${id}`} style={{ color: '#1976d2', fontSize: '0.9rem' }}>
          &larr; 返回详情
        </Link>
      </div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#222', marginBottom: 24 }}>
        编辑备忘录
      </h1>
      <MemoForm
        initialTitle={memo.title}
        initialContent={memo.content}
        onSubmit={handleSubmit}
        submitText="保存"
        loading={submitting}
      />
    </div>
  );
}
