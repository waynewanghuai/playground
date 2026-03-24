import { useState, type FormEvent } from 'react';
import './MemoForm.css';

interface MemoFormProps {
  initialTitle?: string;
  initialContent?: string;
  onSubmit: (title: string, content: string) => Promise<void>;
  submitText: string;
  loading?: boolean;
}

export default function MemoForm({
  initialTitle = '',
  initialContent = '',
  onSubmit,
  submitText,
  loading = false,
}: MemoFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [contentError, setContentError] = useState('');

  const validate = (): boolean => {
    let valid = true;
    setTitleError('');
    setContentError('');

    if (!title.trim()) {
      setTitleError('标题不能为空');
      valid = false;
    } else if (title.length > 200) {
      setTitleError('标题不能超过200个字符');
      valid = false;
    }

    if (content.length > 10000) {
      setContentError('正文不能超过10000个字符');
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validate()) return;

    try {
      await onSubmit(title.trim(), content);
    } catch (err: any) {
      setError(err.message || '操作失败');
    }
  };

  return (
    <form className="memo-form" onSubmit={handleSubmit}>
      {error && <div className="memo-form-error">{error}</div>}

      <div className="form-group">
        <label htmlFor="title" className="form-label">标题</label>
        <input
          id="title"
          type="text"
          className={`form-input ${titleError ? 'input-error' : ''}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="请输入标题"
          maxLength={200}
          disabled={loading}
        />
        {titleError && <span className="field-error">{titleError}</span>}
        <span className="char-count">{title.length}/200</span>
      </div>

      <div className="form-group">
        <label htmlFor="content" className="form-label">正文</label>
        <textarea
          id="content"
          className={`form-textarea ${contentError ? 'input-error' : ''}`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="请输入正文内容（可选）"
          maxLength={10000}
          rows={12}
          disabled={loading}
        />
        {contentError && <span className="field-error">{contentError}</span>}
        <span className="char-count">{content.length}/10000</span>
      </div>

      <button type="submit" className="btn-submit" disabled={loading}>
        {loading ? '提交中...' : submitText}
      </button>
    </form>
  );
}
