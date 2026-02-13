# 京东 Cookie 管理系统

一个完整的京东 Cookie 管理系统，支持青龙面板集成、定时检测、邮件通知等功能。

## ✨ 功能特性

### Cookie 管理
- 添加、更新、删除 Cookie
- 单个/批量检测 Cookie 有效性
- 从青龙面板同步 Cookie

### 邮件通知
- SMTP 邮件服务器配置
- Cookie 失效时自动发送邮件提醒
- Cookie 更新成功时发送确认邮件
- 测试邮件发送功能

### 定时检测
- 每天自动检测所有 Cookie 状态
- 支持自定义检测时间（Cron 表达式）
- 状态变更时自动通知绑定的邮箱

### 操作日志
- 检测日志 - 记录所有检测结果
- 更新日志 - 记录 Cookie 更新操作
- 通知日志 - 记录邮件发送状态

## 🚀 快速开始

### 方式一：Node.js 本地开发

#### 1. 克隆项目
```bash
git clone https://github.com/your-repo/jd-cookie-manager.git
cd jd-cookie-manager
```

#### 2. 安装依赖
```bash
npm install
```

#### 3. 初始化数据库
```bash
npm run db:push
```

#### 4. 启动开发服务器
```bash
# 终端 1：启动主应用
npm run dev

# 终端 2：启动定时服务（可选）
npm run scheduler
```

#### 5. 访问应用
打开浏览器访问：`http://localhost:3000`

### 方式二：Docker 部署

#### 1. 构建镜像
```bash
docker build -t jd-cookie-manager:latest .
```

#### 2. 启动服务
```bash
docker-compose up -d
```

#### 3. 查看日志
```bash
docker-compose logs -f
```

## 📜 NPM 脚本说明

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 (端口 3000) |
| `npm run build` | 构建生产版本 |
| `npm run start` | 启动生产服务器 |
| `npm run scheduler` | 启动定时检测服务 (端口 3002) |
| `npm run db:push` | 推送数据库变更 |
| `npm run db:generate` | 生成 Prisma Client |
| `npm run lint` | 代码检查 |

## ⚙️ 环境变量配置

创建 `.env` 文件或通过环境变量配置：

```env
# 数据库配置
DATABASE_URL=file:./db/custom.db

# 定时检测时间（Cron 表达式，默认每天 8:00）
CHECK_CRON=0 8 * * *

# 时区设置
TZ=Asia/Shanghai

# 定时服务端口
SCHEDULER_PORT=3002
```

## 🐳 Docker Compose 示例

```yaml
version: '3.8'

services:
  jd-cookie-manager:
    image: jd-cookie-manager:latest
    container_name: jd-cookie-manager
    restart: unless-stopped
    ports:
      - "3000:3000"
      - "3002:3002"
    volumes:
      - ./data:/app/data
      - ./db:/app/db
    environment:
      - DATABASE_URL=file:/app/db/custom.db
      - CHECK_CRON=0 8 * * *
      - TZ=Asia/Shanghai
```

## 📖 使用指南

### 1. 配置青龙面板
1. 进入"青龙面板"标签页
2. 点击"添加青龙配置"
3. 填写青龙面板地址、Client ID 和 Client Secret
4. 保存后点击"从青龙同步"导入 Cookie

### 2. 配置邮件通知
1. 进入"邮件配置"标签页
2. 点击"添加邮件配置"
3. 填写 SMTP 服务器信息：
   - SMTP 服务器地址（如：`smtp.qq.com`）
   - 端口（SSL 一般为 465）
   - 用户名（邮箱地址）
   - 密码（授权码）
   - 发件人邮箱
4. 保存后点击"发送测试邮件"验证配置

### 3. 绑定通知邮箱
1. 在 Cookie 列表中找到需要通知的账号
2. 点击"绑定通知"按钮
3. 填写接收通知的邮箱地址
4. 选择需要通知的场景：
   - Cookie 失效时通知
   - Cookie 即将过期时通知
   - Cookie 更新成功时通知

### 4. 更新 Cookie
1. 在 Cookie 列表中点击"更新"按钮
2. 输入新的 Cookie 值（pt_key）
3. 保存后系统会自动同步到青龙面板

## 📁 项目结构

```
├── src/
│   ├── app/
│   │   ├── page.tsx           # 前端主页面
│   │   └── api/               # 后端 API
│   └── lib/
│       ├── db.ts              # 数据库连接
│       └── email.ts           # 邮件发送工具
├── prisma/
│   └── schema.prisma          # 数据库模型
├── mini-services/
│   └── scheduler/             # 定时检测服务
├── Dockerfile
├── docker-compose.yml
└── docker-entrypoint.sh
```

## 🔧 技术栈

- **前端**: Next.js 16 + React 19 + Tailwind CSS + shadcn/ui
- **后端**: Next.js API Routes + Prisma ORM
- **数据库**: SQLite
- **定时服务**: Node.js + node-cron + nodemailer

## 📝 注意事项

1. **数据持久化**: Docker 部署时请确保 `./db` 目录正确挂载
2. **邮件配置**: 部分邮箱（如 QQ 邮箱）需要使用授权码而非密码
3. **Cookie 检测**: 检测频率不宜过高，以免触发京东风控
4. **安全性**: 建议在生产环境中配置 HTTPS

## 📄 License

MIT

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！
