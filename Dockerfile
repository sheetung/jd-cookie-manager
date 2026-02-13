# 构建阶段
FROM node:20-alpine AS builder

WORKDIR /app

# 安装 Bun
RUN npm install -g bun

# 复制依赖文件
COPY package.json bun.lock ./
COPY mini-services/scheduler/package.json ./mini-services/scheduler/

# 安装主项目依赖
RUN bun install --frozen-lockfile

# 安装定时服务依赖
RUN cd mini-services/scheduler && bun install --frozen-lockfile

# 复制源代码
COPY . .

# 生成 Prisma Client
RUN bun run db:generate

# 构建应用
RUN bun run build

# 生产阶段
FROM node:20-alpine AS runner

WORKDIR /app

# 安装必要工具
RUN apk add --no-cache curl

# 设置环境变量
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制构建产物
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# 复制 Prisma 相关文件
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma

# 复制定时服务
COPY --from=builder /app/mini-services/scheduler ./mini-services/scheduler
COPY --from=builder /app/node_modules/node-cron ./node_modules/node-cron
COPY --from=builder /app/node_modules/nodemailer ./node_modules/nodemailer

# 复制启动脚本
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

# 创建数据目录
RUN mkdir -p /app/db && chown -R nextjs:nodejs /app/db

USER nextjs

EXPOSE 3000 3002

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

ENTRYPOINT ["./docker-entrypoint.sh"]
