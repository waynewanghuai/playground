# HTTPS MITM 代理服务器设计文档

## 项目概述

一个基于 Python asyncio 的 HTTPS 中间人代理服务器，用户配置电脑代理后，可以抓取所有 HTTP/HTTPS 请求的数据包（包括请求头、响应头、body 等）。

## 架构设计

### 核心原理

- HTTP 代理：直接转发请求并记录
- HTTPS MITM：收到 CONNECT 请求后，用用户提供的 CA 证书动态签发目标域名的证书，实现中间人解密

### 文件结构

```
proxy/
├── __init__.py
├── __main__.py        # 入口点
├── config.py          # 配置和命令行参数
├── server.py          # asyncio 主服务器
├── handler.py         # 连接处理（HTTP转发/HTTPS MITM）
├── certstore.py       # 动态证书生成和缓存
├── http_parser.py     # HTTP 请求/响应解析
└── logger.py          # 结构化日志
setup_ca.sh            # CA 证书生成辅助脚本
```

### 关键流程

1. HTTPS MITM 流程：客户端发送 CONNECT → 代理返回 200 → 用动态证书与客户端建立 TLS → 连接上游真实服务器 → 解密并记录流量
2. 证书生成：使用 openssl 命令行动态为每个域名生成证书，由用户的 CA 签发，支持 SAN 扩展
3. 日志记录：JSON 格式记录每个请求/响应，包含 method、url、headers、body preview、status code、耗时等

### 技术选型

- Python 3 + asyncio（纯标准库，无第三方依赖）
- openssl CLI 生成证书（避免 cryptography 库兼容性问题）
- TLS: ssl 标准库 + asyncio.start_tls (server_side=True)
- 强制 HTTP/1.1（避免 HTTP/2 复杂性）

### 使用方式

```bash
# 1. 生成 CA 证书（如果没有）
bash setup_ca.sh

# 2. 将 ca.pem 导入系统/浏览器信任列表

# 3. 启动代理
python -m proxy --ca-cert ca.pem --ca-key ca.key --port 8080

# 4. 配置系统代理为 127.0.0.1:8080
```
