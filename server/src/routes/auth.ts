import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database';
import { User } from '../types';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'memo-app-secret-key';
const JWT_EXPIRES_IN = '7d';

// POST /api/auth/register
router.post('/register', (req: Request, res: Response) => {
  const { username, password } = req.body;

  // Validate username
  if (
    !username ||
    typeof username !== 'string' ||
    username.length < 3 ||
    username.length > 32 ||
    !/^[a-zA-Z0-9_]+$/.test(username)
  ) {
    sendError(res, 400, 'INVALID_USERNAME', '用户名格式不合法，需3~32个字符，仅允许字母、数字和下划线');
    return;
  }

  // Validate password
  if (
    !password ||
    typeof password !== 'string' ||
    password.length < 6 ||
    password.length > 64
  ) {
    sendError(res, 400, 'INVALID_PASSWORD', '密码格式不合法，需6~64个字符');
    return;
  }

  // Check if username exists
  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as User | undefined;
  if (existingUser) {
    sendError(res, 400, 'USERNAME_EXISTS', '用户名已存在');
    return;
  }

  // Hash password and insert user
  const hashedPassword = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, hashedPassword);

  const userId = result.lastInsertRowid as number;
  const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  sendSuccess(res, {
    user: {
      id: userId,
      username,
    },
    token,
  }, 201);
});

// POST /api/auth/login
router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    sendError(res, 401, 'INVALID_CREDENTIALS', '用户名或密码错误');
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;
  if (!user) {
    sendError(res, 401, 'INVALID_CREDENTIALS', '用户名或密码错误');
    return;
  }

  const passwordMatch = bcrypt.compareSync(password, user.password);
  if (!passwordMatch) {
    sendError(res, 401, 'INVALID_CREDENTIALS', '用户名或密码错误');
    return;
  }

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  sendSuccess(res, {
    user: {
      id: user.id,
      username: user.username,
    },
    token,
  });
});

export default router;
