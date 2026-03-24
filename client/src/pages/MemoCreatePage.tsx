import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import MemoForm from '../components/MemoForm';

export default function MemoCreatePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (title: string, content: string) => {
    setLoading(true);
    try {
      const data = await api.createMemo(title, content);
      navigate(`/memos/${data.memo.id}`, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ marginBottom: 16 }}>
        <Link to="/memos" style={{ color: '#1976d2', fontSize: '0.9rem' }}>
          &larr; 返回列表
        </Link>
      </div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#222', marginBottom: 24 }}>
        新建备忘录
      </h1>
      <MemoForm
        onSubmit={handleSubmit}
        submitText="创建"
        loading={loading}
      />
    </div>
  );
}
