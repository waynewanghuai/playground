# 备忘录（Memo）网站需求文档

## 1. 项目概述

本项目是一个简单实用的备忘录（Memo）Web 应用，允许用户在线创建、编辑、删除和查看个人备忘录。系统提供用户注册与登录功能，每位用户只能管理自己的备忘录，确保数据隔离与安全。

### 1.1 项目目标

- 提供简洁直观的备忘录管理界面
- 支持备忘录的完整生命周期管理（创建、查看、编辑、删除）
- 提供按时间排序的备忘录列表和关键词搜索功能
- 支持桌面端和移动端的响应式访问

### 1.2 目标用户

需要在线记录和管理个人备忘事项的普通用户。

---

## 2. 功能需求

### 2.1 用户注册和登录

#### 2.1.1 用户注册

- 用户通过提供用户名和密码完成注册。
- 用户名要求：
  - 长度为 3 ~ 32 个字符。
  - 仅允许字母、数字和下划线。
  - 在系统内唯一，不可重复。
- 密码要求：
  - 长度为 6 ~ 64 个字符。
- 注册成功后，系统返回 JWT Token，用户自动进入登录状态。
- 注册失败时（如用户名已存在、格式不合法），返回明确的错误信息。

#### 2.1.2 用户登录

- 用户通过用户名和密码进行登录。
- 登录成功后，系统签发 JWT Token 返回给客户端。
- 客户端在后续请求中通过 `Authorization: Bearer <token>` 请求头携带 Token。
- Token 有效期为 7 天，过期后需重新登录。
- 登录失败时（用户名或密码错误），返回统一的错误提示，不区分是用户名错误还是密码错误。

#### 2.1.3 用户登出

- 客户端删除本地存储的 Token 即可完成登出，无需调用后端接口。

### 2.2 备忘录 CRUD

#### 2.2.1 创建备忘录

- 登录用户可以创建新的备忘录。
- 每条备忘录包含标题（title）和正文（content）。
- 标题要求：
  - 不可为空。
  - 最大长度 200 个字符。
- 正文要求：
  - 可以为空。
  - 最大长度 10000 个字符。
- 创建成功后，系统自动记录创建时间和更新时间。

#### 2.2.2 查看备忘录

- 用户可以查看自己的单条备忘录详情，包括标题、正文、创建时间和更新时间。
- 用户不能查看其他用户的备忘录。

#### 2.2.3 编辑备忘录

- 用户可以修改自己的备忘录的标题和正文。
- 修改成功后，系统自动更新「更新时间」字段。
- 用户不能编辑其他用户的备忘录。

#### 2.2.4 删除备忘录

- 用户可以删除自己的备忘录。
- 删除为物理删除，不可恢复。
- 用户不能删除其他用户的备忘录。

### 2.3 备忘录列表展示

- 用户可以查看自己所有备忘录的列表。
- 列表默认按更新时间降序排列（最近更新的排在最前面）。
- 列表中每条备忘录展示：标题、正文摘要（前 100 个字符）、更新时间。
- 支持分页，每页默认 20 条，可通过参数自定义每页条数（最大 100）。

### 2.4 备忘录搜索功能

- 用户可以通过关键词搜索自己的备忘录。
- 搜索范围覆盖标题和正文。
- 搜索结果按相关性或更新时间降序排列。
- 搜索结果支持分页，规则与列表展示一致。
- 关键词为空时等同于查看完整列表。

### 2.5 备忘录内容格式

- 标题为纯文本。
- 正文为纯文本（不支持富文本或 Markdown 渲染）。

---

## 3. 非功能需求

### 3.1 技术栈

| 层级   | 技术选型                        |
| ------ | ------------------------------- |
| 前端   | React 18 + TypeScript           |
| 后端   | Node.js + Express + TypeScript  |
| 数据库 | SQLite（通过 better-sqlite3）   |
| 认证   | JWT（jsonwebtoken）             |
| 密码   | bcrypt 哈希存储                 |

### 3.2 前端要求

- 使用 React 18 + TypeScript 构建单页应用（SPA）。
- 使用 React Router 实现前端路由。
- 页面列表：
  - `/login` — 登录页
  - `/register` — 注册页
  - `/memos` — 备忘录列表页（首页）
  - `/memos/new` — 新建备忘录页
  - `/memos/:id` — 备忘录详情页
  - `/memos/:id/edit` — 编辑备忘录页
- 未登录用户访问需要认证的页面时，自动跳转到登录页。
- 响应式设计，兼容桌面端（>= 1024px）、平板端（>= 768px）和移动端（< 768px）。

### 3.3 后端要求

- 使用 Express 框架，TypeScript 编写。
- RESTful API 设计风格。
- 使用中间件进行 JWT 认证校验。
- 统一的错误响应格式。
- 密码使用 bcrypt 进行哈希后存储，不存储明文密码。

### 3.4 API 设计规范

- 基础路径：`/api`
- 请求和响应均使用 JSON 格式。
- 统一响应结构：
  - 成功响应：`{ "success": true, "data": ... }`
  - 错误响应：`{ "success": false, "error": { "code": "ERROR_CODE", "message": "错误描述" } }`
- HTTP 状态码使用：
  - `200` — 成功
  - `201` — 创建成功
  - `400` — 请求参数错误
  - `401` — 未认证
  - `403` — 无权限
  - `404` — 资源不存在
  - `500` — 服务器内部错误

### 3.5 安全要求

- 密码使用 bcrypt 哈希存储（salt rounds >= 10）。
- JWT Token 使用服务端密钥签名，有效期 7 天。
- 所有备忘录操作均需验证用户身份，确保用户只能操作自己的数据。
- 对用户输入进行合法性校验，防止注入攻击。

### 3.6 性能要求

- 页面首次加载时间不超过 3 秒（正常网络环境下）。
- API 响应时间不超过 500 毫秒。

---

## 4. API 接口列表

### 4.1 认证相关接口

#### 4.1.1 用户注册

```
POST /api/auth/register
```

**请求体：**

```json
{
  "username": "string, 必填, 3~32个字符, 仅允许字母/数字/下划线",
  "password": "string, 必填, 6~64个字符"
}
```

**成功响应（201）：**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "zhangsan"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**失败响应示例（400）：**

```json
{
  "success": false,
  "error": {
    "code": "USERNAME_EXISTS",
    "message": "用户名已存在"
  }
}
```

**可能的错误码：**

| 错误码               | 说明               |
| -------------------- | ------------------ |
| `INVALID_USERNAME`   | 用户名格式不合法   |
| `INVALID_PASSWORD`   | 密码格式不合法     |
| `USERNAME_EXISTS`    | 用户名已被注册     |

---

#### 4.1.2 用户登录

```
POST /api/auth/login
```

**请求体：**

```json
{
  "username": "string, 必填",
  "password": "string, 必填"
}
```

**成功响应（200）：**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "zhangsan"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**失败响应示例（401）：**

```json
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "用户名或密码错误"
  }
}
```

---

### 4.2 备忘录相关接口

> 以下接口均需要在请求头中携带 `Authorization: Bearer <token>`，未携带或 Token 无效时返回 `401`。

#### 4.2.1 获取备忘录列表

```
GET /api/memos?page=1&limit=20&search=关键词
```

**查询参数：**

| 参数     | 类型   | 必填 | 默认值 | 说明                               |
| -------- | ------ | ---- | ------ | ---------------------------------- |
| `page`   | number | 否   | 1      | 页码，从 1 开始                    |
| `limit`  | number | 否   | 20     | 每页条数，范围 1 ~ 100             |
| `search` | string | 否   | 空     | 搜索关键词，匹配标题和正文         |

**成功响应（200）：**

```json
{
  "success": true,
  "data": {
    "memos": [
      {
        "id": 1,
        "title": "会议纪要",
        "content": "今天讨论了以下几个议题...",
        "createdAt": "2026-03-20T10:00:00.000Z",
        "updatedAt": "2026-03-21T15:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "totalPages": 3
    }
  }
}
```

> 注意：列表接口返回完整的 `content` 字段，前端自行截断显示为摘要。

---

#### 4.2.2 获取单条备忘录

```
GET /api/memos/:id
```

**路径参数：**

| 参数 | 类型   | 说明       |
| ---- | ------ | ---------- |
| `id` | number | 备忘录 ID  |

**成功响应（200）：**

```json
{
  "success": true,
  "data": {
    "memo": {
      "id": 1,
      "title": "会议纪要",
      "content": "今天讨论了以下几个议题：\n1. 项目进度\n2. 资源分配\n3. 下周计划",
      "createdAt": "2026-03-20T10:00:00.000Z",
      "updatedAt": "2026-03-21T15:30:00.000Z"
    }
  }
}
```

**失败响应示例（404）：**

```json
{
  "success": false,
  "error": {
    "code": "MEMO_NOT_FOUND",
    "message": "备忘录不存在"
  }
}
```

---

#### 4.2.3 创建备忘录

```
POST /api/memos
```

**请求体：**

```json
{
  "title": "string, 必填, 最大200个字符",
  "content": "string, 可选, 最大10000个字符"
}
```

**成功响应（201）：**

```json
{
  "success": true,
  "data": {
    "memo": {
      "id": 2,
      "title": "新的备忘录",
      "content": "这是正文内容",
      "createdAt": "2026-03-24T08:00:00.000Z",
      "updatedAt": "2026-03-24T08:00:00.000Z"
    }
  }
}
```

**可能的错误码：**

| 错误码             | 说明               |
| ------------------ | ------------------ |
| `TITLE_REQUIRED`   | 标题不能为空       |
| `TITLE_TOO_LONG`   | 标题超过200个字符  |
| `CONTENT_TOO_LONG` | 正文超过10000个字符|

---

#### 4.2.4 更新备忘录

```
PUT /api/memos/:id
```

**路径参数：**

| 参数 | 类型   | 说明       |
| ---- | ------ | ---------- |
| `id` | number | 备忘录 ID  |

**请求体：**

```json
{
  "title": "string, 必填, 最大200个字符",
  "content": "string, 可选, 最大10000个字符"
}
```

**成功响应（200）：**

```json
{
  "success": true,
  "data": {
    "memo": {
      "id": 2,
      "title": "更新后的标题",
      "content": "更新后的正文内容",
      "createdAt": "2026-03-24T08:00:00.000Z",
      "updatedAt": "2026-03-24T09:30:00.000Z"
    }
  }
}
```

**可能的错误码：**

| 错误码             | 说明                           |
| ------------------ | ------------------------------ |
| `MEMO_NOT_FOUND`   | 备忘录不存在或无权访问         |
| `TITLE_REQUIRED`   | 标题不能为空                   |
| `TITLE_TOO_LONG`   | 标题超过200个字符              |
| `CONTENT_TOO_LONG` | 正文超过10000个字符            |

---

#### 4.2.5 删除备忘录

```
DELETE /api/memos/:id
```

**路径参数：**

| 参数 | 类型   | 说明       |
| ---- | ------ | ---------- |
| `id` | number | 备忘录 ID  |

**成功响应（200）：**

```json
{
  "success": true,
  "data": {
    "message": "备忘录已删除"
  }
}
```

**失败响应示例（404）：**

```json
{
  "success": false,
  "error": {
    "code": "MEMO_NOT_FOUND",
    "message": "备忘录不存在或无权访问"
  }
}
```

---

## 5. 数据模型设计

### 5.1 用户表（users）

| 字段名       | 类型         | 约束                          | 说明                     |
| ------------ | ------------ | ----------------------------- | ------------------------ |
| `id`         | INTEGER      | PRIMARY KEY, AUTOINCREMENT    | 用户唯一标识             |
| `username`   | VARCHAR(32)  | NOT NULL, UNIQUE              | 用户名                   |
| `password`   | VARCHAR(128) | NOT NULL                      | bcrypt 哈希后的密码      |
| `created_at` | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 注册时间           |

**建表 SQL：**

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(32) NOT NULL UNIQUE,
    password VARCHAR(128) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 5.2 备忘录表（memos）

| 字段名       | 类型          | 约束                          | 说明                     |
| ------------ | ------------- | ----------------------------- | ------------------------ |
| `id`         | INTEGER       | PRIMARY KEY, AUTOINCREMENT    | 备忘录唯一标识           |
| `user_id`    | INTEGER       | NOT NULL, FOREIGN KEY         | 所属用户 ID              |
| `title`      | VARCHAR(200)  | NOT NULL                      | 标题                     |
| `content`    | TEXT          | NOT NULL, DEFAULT ''          | 正文内容                 |
| `created_at` | DATETIME      | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 创建时间           |
| `updated_at` | DATETIME      | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 最后更新时间       |

**建表 SQL：**

```sql
CREATE TABLE memos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_memos_user_id ON memos(user_id);
CREATE INDEX idx_memos_updated_at ON memos(updated_at);
```

### 5.3 实体关系

```
users (1) ----< (N) memos
```

一个用户可以拥有多条备忘录，每条备忘录只属于一个用户。删除用户时，其所有备忘录一并删除（CASCADE）。

---

## 6. 附录

### 6.1 项目目录结构（建议）

```
memo-app/
├── client/                  # 前端项目
│   ├── src/
│   │   ├── components/      # 通用组件
│   │   ├── pages/           # 页面组件
│   │   ├── services/        # API 调用封装
│   │   ├── hooks/           # 自定义 Hooks
│   │   ├── types/           # TypeScript 类型定义
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── tsconfig.json
├── server/                  # 后端项目
│   ├── src/
│   │   ├── routes/          # 路由定义
│   │   ├── middleware/      # 中间件（认证等）
│   │   ├── models/          # 数据库操作
│   │   ├── types/           # TypeScript 类型定义
│   │   ├── utils/           # 工具函数
│   │   ├── database.ts      # 数据库初始化
│   │   └── app.ts           # Express 应用入口
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

### 6.2 错误码汇总

| 错误码                | HTTP 状态码 | 说明                   |
| --------------------- | ----------- | ---------------------- |
| `INVALID_USERNAME`    | 400         | 用户名格式不合法       |
| `INVALID_PASSWORD`    | 400         | 密码格式不合法         |
| `USERNAME_EXISTS`     | 400         | 用户名已被注册         |
| `INVALID_CREDENTIALS` | 401         | 用户名或密码错误       |
| `UNAUTHORIZED`        | 401         | 未提供或无效的 Token   |
| `FORBIDDEN`           | 403         | 无权限操作该资源       |
| `MEMO_NOT_FOUND`      | 404         | 备忘录不存在           |
| `TITLE_REQUIRED`      | 400         | 标题不能为空           |
| `TITLE_TOO_LONG`      | 400         | 标题超过200个字符      |
| `CONTENT_TOO_LONG`    | 400         | 正文超过10000个字符    |
| `INTERNAL_ERROR`      | 500         | 服务器内部错误         |
