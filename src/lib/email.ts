import nodemailer from "nodemailer";
import { db } from "./db";

interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

interface EmailConfig {
  id: string;
  name: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  fromEmail: string;
  fromName: string | null;
  useTLS: boolean;
}

// 创建邮件传输器
function createTransporter(config: EmailConfig) {
  return nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.useTLS,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
  });
}

// 发送邮件
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; error?: string }> {
  try {
    // 获取默认邮件配置
    const config = await db.emailConfig.findFirst({
      where: {
        isActive: true,
        isDefault: true,
      },
    });

    if (!config) {
      return { success: false, error: "没有配置邮件服务器" };
    }

    const transporter = createTransporter(config);

    const result = await transporter.sendMail({
      from: `"${config.fromName || "京东Cookie管理"}" <${config.fromEmail}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    return { success: true };
  } catch (error) {
    console.error("Send email error:", error);
    return { success: false, error: String(error) };
  }
}

// 发送 Cookie 状态通知
export async function sendCookieStatusNotification(params: {
  cookieId: string;
  ptPin: string;
  nickname: string | null;
  status: string;
}): Promise<void> {
  const { cookieId, ptPin, nickname, status } = params;

  try {
    // 获取通知绑定
    const notifications = await db.notificationBinding.findMany({
      where: {
        cookieId,
        isActive: true,
        notifyOnInvalid: status === "invalid" || status === "expired",
      },
    });

    if (notifications.length === 0) return;

    const statusText = status === "invalid" ? "无效" : status === "expired" ? "已过期" : status;
    const accountName = nickname || ptPin;

    for (const notification of notifications) {
      const result = await sendEmail({
        to: notification.email,
        subject: `京东 Cookie 状态提醒 - ${accountName}`,
        text: `您好，

您的京东账号 ${accountName} 的 Cookie 状态已变为：${statusText}。

请及时登录京东账号更新 Cookie 以确保正常使用。

更新方式：
1. 登录京东网页版
2. 获取 Cookie 中的 pt_key 和 pt_pin
3. 在管理系统中更新 Cookie

此邮件由系统自动发送，请勿回复。`,
      });

      // 记录通知日志
      await db.notificationLog.create({
        data: {
          type: "email",
          recipient: notification.email,
          subject: `京东 Cookie 状态提醒 - ${accountName}`,
          content: `Cookie 状态：${statusText}`,
          status: result.success ? "sent" : "failed",
          errorMessage: result.error,
          sentAt: result.success ? new Date() : null,
        },
      });
    }
  } catch (error) {
    console.error("Send cookie status notification error:", error);
  }
}

// 发送更新成功通知
export async function sendUpdateSuccessNotification(params: {
  cookieId: string;
  ptPin: string;
  nickname: string | null;
}): Promise<void> {
  const { cookieId, ptPin, nickname } = params;

  try {
    const notifications = await db.notificationBinding.findMany({
      where: {
        cookieId,
        isActive: true,
        notifyOnUpdate: true,
      },
    });

    if (notifications.length === 0) return;

    const accountName = nickname || ptPin;

    for (const notification of notifications) {
      const result = await sendEmail({
        to: notification.email,
        subject: `京东 Cookie 更新成功 - ${accountName}`,
        text: `您好，

您的京东账号 ${accountName} 的 Cookie 已成功更新。

更新时间：${new Date().toLocaleString("zh-CN")}

此邮件由系统自动发送，请勿回复。`,
      });

      await db.notificationLog.create({
        data: {
          type: "email",
          recipient: notification.email,
          subject: `京东 Cookie 更新成功 - ${accountName}`,
          content: "Cookie 更新成功",
          status: result.success ? "sent" : "failed",
          errorMessage: result.error,
          sentAt: result.success ? new Date() : null,
        },
      });
    }
  } catch (error) {
    console.error("Send update success notification error:", error);
  }
}
