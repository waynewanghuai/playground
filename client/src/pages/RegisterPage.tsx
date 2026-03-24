import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, ApiError } from '../context/AuthContext';
import './AuthForm.css';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const { register, user } = useAuth();
  const navigate = useNavigate();

  if (user) {
    navigate('/memos', { replace: true });
    return null;
  }

  const validate = (): boolean => {
    const errors: typeof fieldErrors = {};
    let valid = true;

    if (!username.trim()) {
      errors.username = '请输入用户名';
      valid = false;
    } else if (username.trim().length < 3 || username.trim().length > 32) {
      errors.username = '用户名长度需为3~32个字符';
      valid = false;
    } else if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
      errors.username = '用户名仅允许字母、数字和下划线';
      valid = false;
    }

    if (!password) {
      errors.password = '请输入密码';
      valid = false;
    } else if (password.length < 6 || password.length > 64) {
      errors.password = '密码长度需为6~64个字符';
      valid = false;
    }

    if (password !== confirmPassword) {
      errors.confirm = '两次输入的密码不一致';
      valid = false;
    }

    setFieldErrors(errors);
    return valid;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validate()) return;

    setLoading(true);
    try {
      await register(username.trim(), password);
      navigate('/memos', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('注册失败，请稍后重试');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Memo</h1>
        <p className="auth-subtitle">创建新账户</p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username" className="form-label">用户名</label>
            <input
              id="username"
              type="text"
              className={`form-input ${fieldErrors.username ? 'input-error' : ''}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名"
              disabled={loading}
              autoComplete="username"
            />
            {fieldErrors.username && <span className="field-error">{fieldErrors.username}</span>}
            <span className="field-hint">3~32个字符，仅允许字母、数字和下划线</span>
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">密码</label>
            <input
              id="password"
              type="password"
              className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
              disabled={loading}
              autoComplete="new-password"
            />
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            <span className="field-hint">6~64个字符</span>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">确认密码</label>
            <input
              id="confirmPassword"
              type="password"
              className={`form-input ${fieldErrors.confirm ? 'input-error' : ''}`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="请再次输入密码"
              disabled={loading}
              autoComplete="new-password"
            />
            {fieldErrors.confirm && <span className="field-error">{fieldErrors.confirm}</span>}
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? '注册中...' : '注册'}
          </button>
        </form>

        <div className="auth-footer">
          已有账户？<Link to="/login">立即登录</Link>
        </div>
      </div>
    </div>
  );
}
