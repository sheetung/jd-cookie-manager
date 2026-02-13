#!/bin/sh
set -e

echo "🚀 Starting JD Cookie Manager..."

# 初始化数据库
echo "📦 Initializing database..."
cd /app
npx prisma db push --skip-generate

# 启动定时服务（后台运行）
echo "⏰ Starting scheduler service on port 3002..."
cd /app/mini-services/scheduler
node index.js &
SCHEDULER_PID=$!
echo "Scheduler started with PID: $SCHEDULER_PID"

# 等待定时服务启动
sleep 2

# 检查定时服务是否正常运行
if kill -0 $SCHEDULER_PID 2>/dev/null; then
    echo "✅ Scheduler service is running"
else
    echo "⚠️ Scheduler service failed to start, continuing without scheduler..."
fi

# 启动主应用
echo "🌐 Starting Next.js application on port 3000..."
cd /app
exec node server.js
