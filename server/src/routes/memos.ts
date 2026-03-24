import { Router, Response } from 'express';
import db from '../database';
import { AuthRequest, Memo } from '../types';
import { sendSuccess, sendError } from '../utils/response';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// All memo routes require authentication
router.use(authMiddleware);

// GET /api/memos
router.get('/', (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
  const search = (req.query.search as string) || '';
  const offset = (page - 1) * limit;

  let memos: Memo[];
  let total: number;

  if (search) {
    const searchPattern = `%${search}%`;

    const countResult = db.prepare(
      'SELECT COUNT(*) as count FROM memos WHERE user_id = ? AND (title LIKE ? OR content LIKE ?)'
    ).get(userId, searchPattern, searchPattern) as { count: number };
    total = countResult.count;

    memos = db.prepare(
      'SELECT id, title, content, created_at, updated_at FROM memos WHERE user_id = ? AND (title LIKE ? OR content LIKE ?) ORDER BY updated_at DESC LIMIT ? OFFSET ?'
    ).all(userId, searchPattern, searchPattern, limit, offset) as Memo[];
  } else {
    const countResult = db.prepare(
      'SELECT COUNT(*) as count FROM memos WHERE user_id = ?'
    ).get(userId) as { count: number };
    total = countResult.count;

    memos = db.prepare(
      'SELECT id, title, content, created_at, updated_at FROM memos WHERE user_id = ? ORDER BY updated_at DESC LIMIT ? OFFSET ?'
    ).all(userId, limit, offset) as Memo[];
  }

  const totalPages = Math.ceil(total / limit);

  sendSuccess(res, {
    memos: memos.map((m) => ({
      id: m.id,
      title: m.title,
      content: m.content,
      createdAt: m.created_at,
      updatedAt: m.updated_at,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
});

// GET /api/memos/:id
router.get('/:id', (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const memoId = parseInt(req.params.id);

  if (isNaN(memoId)) {
    sendError(res, 404, 'MEMO_NOT_FOUND', '备忘录不存在');
    return;
  }

  const memo = db.prepare(
    'SELECT id, title, content, created_at, updated_at FROM memos WHERE id = ? AND user_id = ?'
  ).get(memoId, userId) as Memo | undefined;

  if (!memo) {
    sendError(res, 404, 'MEMO_NOT_FOUND', '备忘录不存在');
    return;
  }

  sendSuccess(res, {
    memo: {
      id: memo.id,
      title: memo.title,
      content: memo.content,
      createdAt: memo.created_at,
      updatedAt: memo.updated_at,
    },
  });
});

// POST /api/memos
router.post('/', (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const { title, content } = req.body;

  // Validate title
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    sendError(res, 400, 'TITLE_REQUIRED', '标题不能为空');
    return;
  }

  if (title.length > 200) {
    sendError(res, 400, 'TITLE_TOO_LONG', '标题超过200个字符');
    return;
  }

  // Validate content
  const memoContent = content || '';
  if (typeof memoContent === 'string' && memoContent.length > 10000) {
    sendError(res, 400, 'CONTENT_TOO_LONG', '正文超过10000个字符');
    return;
  }

  const now = new Date().toISOString();
  const result = db.prepare(
    'INSERT INTO memos (user_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, title.trim(), memoContent, now, now);

  const memoId = result.lastInsertRowid as number;

  sendSuccess(res, {
    memo: {
      id: memoId,
      title: title.trim(),
      content: memoContent,
      createdAt: now,
      updatedAt: now,
    },
  }, 201);
});

// PUT /api/memos/:id
router.put('/:id', (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const memoId = parseInt(req.params.id);
  const { title, content } = req.body;

  if (isNaN(memoId)) {
    sendError(res, 404, 'MEMO_NOT_FOUND', '备忘录不存在或无权访问');
    return;
  }

  // Check memo exists and belongs to user
  const existing = db.prepare('SELECT id FROM memos WHERE id = ? AND user_id = ?').get(memoId, userId);
  if (!existing) {
    sendError(res, 404, 'MEMO_NOT_FOUND', '备忘录不存在或无权访问');
    return;
  }

  // Validate title
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    sendError(res, 400, 'TITLE_REQUIRED', '标题不能为空');
    return;
  }

  if (title.length > 200) {
    sendError(res, 400, 'TITLE_TOO_LONG', '标题超过200个字符');
    return;
  }

  // Validate content
  const memoContent = content || '';
  if (typeof memoContent === 'string' && memoContent.length > 10000) {
    sendError(res, 400, 'CONTENT_TOO_LONG', '正文超过10000个字符');
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE memos SET title = ?, content = ?, updated_at = ? WHERE id = ? AND user_id = ?'
  ).run(title.trim(), memoContent, now, memoId, userId);

  const memo = db.prepare(
    'SELECT id, title, content, created_at, updated_at FROM memos WHERE id = ?'
  ).get(memoId) as Memo;

  sendSuccess(res, {
    memo: {
      id: memo.id,
      title: memo.title,
      content: memo.content,
      createdAt: memo.created_at,
      updatedAt: memo.updated_at,
    },
  });
});

// DELETE /api/memos/:id
router.delete('/:id', (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const memoId = parseInt(req.params.id);

  if (isNaN(memoId)) {
    sendError(res, 404, 'MEMO_NOT_FOUND', '备忘录不存在或无权访问');
    return;
  }

  const result = db.prepare('DELETE FROM memos WHERE id = ? AND user_id = ?').run(memoId, userId);

  if (result.changes === 0) {
    sendError(res, 404, 'MEMO_NOT_FOUND', '备忘录不存在或无权访问');
    return;
  }

  sendSuccess(res, {
    message: '备忘录已删除',
  });
});

export default router;
