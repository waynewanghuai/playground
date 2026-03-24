import { Link } from 'react-router-dom';
import type { Memo } from '../types';
import './MemoCard.css';

interface MemoCardProps {
  memo: Memo;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen) + '...';
}

export default function MemoCard({ memo }: MemoCardProps) {
  return (
    <Link to={`/memos/${memo.id}`} className="memo-card">
      <h3 className="memo-card-title">{memo.title}</h3>
      <p className="memo-card-content">
        {memo.content ? truncate(memo.content, 100) : '暂无内容'}
      </p>
      <div className="memo-card-time">{formatDate(memo.updatedAt)}</div>
    </Link>
  );
}
