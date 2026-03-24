import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Memo } from '../types';
import './MemoDetailPage.css';

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function MemoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [memo, setMemo] = useState<Memo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const fetchMemo = async () => {
      if (!id) return;
      setLoading(true);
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

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await api.deleteMemo(Number(id));
      navigate('/memos', { replace: true });
    } catch (err: any) {
      setError(err.message || '删除失败');
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  if (error) {
    return (
      <div className="detail-error">
        <p>{error}</p>
        <Link to="/memos" className="btn-back">返回列表</Link>
      </div>
    );
  }

  if (!memo) {
    return (
      <div className="detail-error">
        <p>备忘录不存在</p>
        <Link to="/memos" className="btn-back">返回列表</Link>
      </div>
    );
  }

  return (
    <div className="memo-detail-page">
      <div className="detail-nav">
        <Link to="/memos" className="btn-back">&larr; 返回列表</Link>
      </div>

      <article className="detail-card">
        <h1 className="detail-title">{memo.title}</h1>

        <div className="detail-meta">
          <span>创建时间：{formatDate(memo.createdAt)}</span>
          <span>更新时间：{formatDate(memo.updatedAt)}</span>
        </div>

        <div className="detail-content">
          {memo.content ? (
            memo.content.split('\n').map((line, i) => (
              <p key={i}>{line || '\u00A0'}</p>
            ))
          ) : (
            <p className="detail-no-content">暂无内容</p>
          )}
        </div>

        <div className="detail-actions">
          <Link to={`/memos/${memo.id}/edit`} className="btn-edit">
            编辑
          </Link>
          <button
            className="btn-delete"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={deleting}
          >
            删除
          </button>
        </div>
      </article>

      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">确认删除</h3>
            <p className="modal-text">确定要删除这条备忘录吗？删除后不可恢复。</p>
            <div className="modal-actions">
              <button
                className="btn-modal-cancel"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
              >
                取消
              </button>
              <button
                className="btn-modal-confirm"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? '删除中...' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
