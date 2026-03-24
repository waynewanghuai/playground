# 备忘录网站技术设计文档

## 1. 系统架构设计

### 1.1 整体架构

```
┌─────────────┐     HTTP      ┌──────────────┐     SQLite     ┌──────────┐
│   React SPA │  ◄──────────► │  Express API │  ◄───────────► │  SQLite  │
│  (client/)  │   REST JSON   │  (server/)   │  better-sqlite3│   .db    │
└─────────────┘               └──────────────┘                └──────────┘
     端口 5173                      端口 3000
```

- 前后端分离架构，前端 React SPA + 后端 Express RESTful API
- 开发环境前端通过 Vite 代理请求到后端
- 数据库使用 SQLite 单文件，通过 better-sqlite3 同步访问

### 1.2 项目目录结构

```
memo-app/
├── server/                     # 后端
│   ├── src/
│   │   ├── app.ts              # Express 应用入口
│   │   ├── database.ts         # 数据库初始化与连接
│   │   ├── routes/
│   │   │   ├── auth.ts         # 认证路由 (register/login)
│   │   │   └── memos.ts        # 备忘录 CRUD 路由
│   │   ├── middleware/
│   │   │   ├── auth.ts         # JWT 认证中间件
│   │   │   └── errorHandler.ts # 全局错误处理
│   │   ├── types/
│   │   │   └── index.ts        # 类型定义
│   │   └── utils/
│   │       └── response.ts     # 统一响应工具
│   ├── package.json
│   └── tsconfig.json
├── client/                     # 前端
│   ├── src/
│   │   ├── main.tsx            # 入口
│   │   ├── App.tsx             # 根组件 + 路由
│   │   ├── api/
│   │   │   └── client.ts       # API 请求封装
│   │   ├── context/
│   │   │   └── AuthContext.tsx  # 认证上下文
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── MemoListPage.tsx
│   │   │   ├── MemoDetailPage.tsx
│   │   │   ├── MemoCreatePage.tsx
│   │   │   └── MemoEditPage.tsx
│   │   ├── components/
│   │   │   ├── Layout.tsx
│   │   │   ├── MemoCard.tsx
│   │   │   ├── MemoForm.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   ├── Pagination.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   └── types/
│   │       └── index.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── package.json                # 根 package.json（脚本入口）
```

## 2. 后端设计

### 2.1 分层架构

- **路由层 (routes/)**: 定义 API 路由，参数校验，调用业务逻辑
- **中间件层 (middleware/)**: JWT 认证、错误处理
- **数据访问层**: 直接在路由中使用 better-sqlite3 操作数据库（项目简单，不需要独立 service/dao 层）

### 2.2 中间件设计

#### JWT 认证中间件 (middleware/auth.ts)
```typescript
// 从 Authorization header 提取 token
// 验证 token 有效性
// 将 userId 注入 req.user
// 无效 token 返回 401
export function authMiddleware(req: Request, res: Response, next: NextFunction)
```

#### 错误处理中间件 (middleware/errorHandler.ts)
```typescript
// 捕获所有未处理错误
// 返回统一格式: { success: false, error: { code, message } }
export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction)
```

### 2.3 数据库设计

使用 better-sqlite3 同步 API，在 database.ts 中初始化：

```typescript
import Database from 'better-sqlite3';
const db = new Database('memo.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 建表
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(32) NOT NULL UNIQUE,
    password VARCHAR(128) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS memos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_memos_user_id ON memos(user_id);
  CREATE INDEX IF NOT EXISTS idx_memos_updated_at ON memos(updated_at);
`);
```

### 2.4 JWT 认证流程

1. 注册/登录成功 → 签发 JWT（payload: { userId }, 有效期 7天）
2. 客户端存储 token 到 localStorage
3. 请求时 Authorization: Bearer <token>
4. auth 中间件解析验证 token，注入 req.user.userId
5. 路由层使用 req.user.userId 进行数据隔离

### 2.5 API 实现要点

| 接口 | 要点 |
|------|------|
| POST /api/auth/register | bcrypt.hashSync(password, 10)，检查用户名唯一 |
| POST /api/auth/login | bcrypt.compareSync，失败不区分用户名/密码错误 |
| GET /api/memos | 分页 LIMIT/OFFSET，search 用 LIKE '%keyword%' |
| GET /api/memos/:id | WHERE id=? AND user_id=? |
| POST /api/memos | INSERT 并返回完整记录 |
| PUT /api/memos/:id | UPDATE SET updated_at=datetime('now') |
| DELETE /api/memos/:id | WHERE id=? AND user_id=? |

## 3. 前端设计

### 3.1 路由设计

```typescript
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />
  <Route element={<ProtectedRoute />}>
    <Route path="/" element={<Navigate to="/memos" />} />
    <Route path="/memos" element={<MemoListPage />} />
    <Route path="/memos/new" element={<MemoCreatePage />} />
    <Route path="/memos/:id" element={<MemoDetailPage />} />
    <Route path="/memos/:id/edit" element={<MemoEditPage />} />
  </Route>
</Routes>
```

### 3.2 状态管理

使用 React Context 管理认证状态：

```typescript
interface AuthState {
  user: { id: number; username: string } | null;
  token: string | null;
}

// AuthContext 提供: user, token, login(), register(), logout()
// token 持久化到 localStorage
```

### 3.3 API 调用层 (api/client.ts)

```typescript
const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('token');
  const res = await fetch(API_BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
  const data = await res.json();
  if (!data.success) throw new ApiError(data.error);
  return data.data;
}

// 导出具体方法
export const api = {
  register: (username: string, password: string) => request('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) }),
  login: (username: string, password: string) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  getMemos: (params: { page?: number; limit?: number; search?: string }) => request(`/memos?${new URLSearchParams(...)}`),
  getMemo: (id: number) => request(`/memos/${id}`),
  createMemo: (title: string, content: string) => request('/memos', { method: 'POST', body: JSON.stringify({ title, content }) }),
  updateMemo: (id: number, title: string, content: string) => request(`/memos/${id}`, { method: 'PUT', body: JSON.stringify({ title, content }) }),
  deleteMemo: (id: number) => request(`/memos/${id}`, { method: 'DELETE' }),
};
```

### 3.4 组件职责

| 组件 | 职责 |
|------|------|
| Layout | 顶部导航栏（logo、用户名、登出按钮），内容区域 |
| ProtectedRoute | 检查登录状态，未登录重定向到 /login |
| LoginPage | 登录表单，调用 auth.login() |
| RegisterPage | 注册表单，调用 auth.register() |
| MemoListPage | 搜索栏 + 备忘录卡片列表 + 分页 + 新建按钮 |
| MemoDetailPage | 显示备忘录详情，编辑/删除按钮 |
| MemoCreatePage | 备忘录表单（复用 MemoForm） |
| MemoEditPage | 加载已有数据的备忘录表单（复用 MemoForm） |
| MemoCard | 列表中的单个备忘录卡片（标题、摘要、时间） |
| MemoForm | 标题输入 + 正文文本域 + 提交按钮 |
| SearchBar | 搜索输入框，防抖触发搜索 |
| Pagination | 页码导航组件 |

### 3.5 样式方案

使用纯 CSS（每个组件一个 .css 文件），实现响应式设计：
- 桌面端 (>=1024px): 列表网格布局
- 平板端 (>=768px): 两列
- 移动端 (<768px): 单列

## 4. 开发计划

1. **阶段一：后端基础** - 项目初始化、数据库、认证接口
2. **阶段二：后端 CRUD** - 备忘录的增删改查 + 搜索分页
3. **阶段三：前端基础** - 项目初始化、路由、认证上下文、登录注册页
4. **阶段四：前端功能** - 备忘录列表、详情、创建、编辑、删除页面
5. **阶段五：联调与完善** - 前后端联调、响应式适配、错误处理完善
