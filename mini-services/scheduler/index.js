const cron = require("node-cron");
const nodemailer = require("nodemailer");
const { PrismaClient } = require("@prisma/client");
const http = require("http");

const db = new PrismaClient();

// 配置
const PORT = process.env.SCHEDULER_PORT || 3002;
const CHECK_CRON = process.env.CHECK_CRON || "0 8 * * *";

console.log(`🚀 JD Cookie Scheduler Service starting on port ${PORT}...`);
console.log(`📅 Check cron: ${CHECK_CRON}`);
console.log(`⏰ Timezone: ${process.env.TZ || "UTC"}`);

// 创建 HTTP 服务器（用于健康检查）
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  
  res.setHeader("Content-Type", "application/json");
  
  if (url.pathname === "/health") {
    res.end(JSON.stringify({ status: "ok", timestamp: new Date().toISOString() }));
    return;
  }
  
  if (url.pathname === "/check") {
    const result = await checkAllCookies();
    res.end(JSON.stringify(result));
    return;
  }
  
  res.statusCode = 404;
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`✅ HTTP server listening on port ${PORT}`);
});

// 定时任务：检测 Cookie
cron.schedule(CHECK_CRON, async () => {
  console.log(`[${new Date().toISOString()}] 开始定时检测 Cookie...`);
  const result = await checkAllCookies();
  console.log(`[${new Date().toISOString()}] Cookie 检测完成:`, result);
}, {
  timezone: process.env.TZ || "Asia/Shanghai"
});

console.log(`📅 定时任务已启动: ${CHECK_CRON}`);

// 检测所有 Cookie
async function checkAllCookies() {
  try {
    const cookies = await db.jDCookie.findMany();
    
    let valid = 0;
    let invalid = 0;
    
    for (const cookie of cookies) {
      try {
        const result = await checkCookie(cookie.ptKey, cookie.ptPin);
        
        // 更新状态
        await db.jDCookie.update({
          where: { id: cookie.id },
          data: {
            status: result.status,
            lastCheckTime: new Date(),
          },
        });
        
        // 记录日志
        await db.cookieCheckLog.create({
          data: {
            cookieId: cookie.id,
            status: result.status,
            message: result.message,
          },
        });
        
        // 状态变为无效时发送通知
        if (result.status === "invalid" || result.status === "expired") {
          await sendNotification(cookie, result.status);
        }
        
        if (result.status === "valid") {
          valid++;
        } else {
          invalid++;
        }
        
        console.log(`检测 ${cookie.ptPin}: ${result.status} - ${result.message}`);
      } catch (error) {
        console.error(`检测 ${cookie.ptPin} 失败:`, error);
        invalid++;
      }
    }
    
    return { success: true, total: cookies.length, valid, invalid };
  } catch (error) {
    console.error("检测所有 Cookie 失败:", error);
    return { success: false, error: String(error) };
  }
}

// 检测单个 Cookie
async function checkCookie(ptKey, ptPin) {
  try {
    const response = await fetch("https://me-api.jd.com/user_new/info/GetJDUserInfoUnion", {
      method: "GET",
      headers: {
        "Cookie": `pt_key=${ptKey};pt_pin=${ptPin};`,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://home.m.jd.com/myJd/home.action",
      },
    });
    
    if (!response.ok) {
      return { status: "unknown", message: `HTTP ${response.status}` };
    }
    
    const data = await response.json();
    
    if (data.code === "0" && data.data?.userInfo?.baseInfo) {
      return { status: "valid", message: "Cookie 有效" };
    } else if (data.msg?.includes("未登录") || data.code === "401") {
      return { status: "invalid", message: "Cookie 无效或已过期" };
    } else {
      return { status: "unknown", message: data.msg || "未知状态" };
    }
  } catch (error) {
    return { status: "unknown", message: `检测失败: ${error}` };
  }
}

// 发送通知
async function sendNotification(cookie, status) {
  try {
    const notifications = await db.notificationBinding.findMany({
      where: {
        cookieId: cookie.id,
        isActive: true,
        notifyOnInvalid: true,
      },
    });
    
    if (notifications.length === 0) return;
    
    const emailConfig = await db.emailConfig.findFirst({
      where: {
        isActive: true,
        isDefault: true,
      },
    });
    
    if (!emailConfig) {
      console.log("没有配置邮件服务器，跳过通知");
      return;
    }
    
    const transporter = nodemailer.createTransport({
      host: emailConfig.smtpHost,
      port: emailConfig.smtpPort,
      secure: emailConfig.useTLS,
      auth: {
        user: emailConfig.smtpUser,
        pass: emailConfig.smtpPass,
      },
    });
    
    for (const notification of notifications) {
      try {
        await transporter.sendMail({
          from: `"${emailConfig.fromName || "京东Cookie管理"}" <${emailConfig.fromEmail}>`,
          to: notification.email,
          subject: `京东 Cookie 状态提醒 - ${cookie.nickname || cookie.ptPin}`,
          text: `您好，

您的京东账号 ${cookie.nickname || cookie.ptPin} 的 Cookie 状态已变为：${status === "invalid" ? "无效" : "已过期"}。

请及时登录京东账号更新 Cookie 以确保正常使用。

此邮件由系统自动发送，请勿回复。`,
        });
        
        await db.notificationLog.create({
          data: {
            type: "email",
            recipient: notification.email,
            subject: `京东 Cookie 状态提醒 - ${cookie.nickname || cookie.ptPin}`,
            content: `Cookie 状态：${status}`,
            status: "sent",
            sentAt: new Date(),
          },
        });
        
        console.log(`邮件已发送至 ${notification.email}`);
      } catch (emailError) {
        console.error(`发送邮件至 ${notification.email} 失败:`, emailError);
        
        await db.notificationLog.create({
          data: {
            type: "email",
            recipient: notification.email,
            subject: `京东 Cookie 状态提醒 - ${cookie.nickname || cookie.ptPin}`,
            content: `Cookie 状态：${status}`,
            status: "failed",
            errorMessage: String(emailError),
          },
        });
      }
    }
  } catch (error) {
    console.error("发送通知失败:", error);
  }
}

console.log(`✅ JD Cookie Scheduler Service ready!`);
