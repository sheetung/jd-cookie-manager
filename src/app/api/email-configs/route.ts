import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 获取所有邮件配置
export async function GET() {
  try {
    const configs = await db.emailConfig.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
    
    return NextResponse.json({
      success: true,
      data: configs,
    });
  } catch (error) {
    console.error("Get email configs error:", error);
    return NextResponse.json(
      { success: false, message: "获取邮件配置失败" },
      { status: 500 }
    );
  }
}

// 添加邮件配置
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, smtpHost, smtpPort, smtpUser, smtpPass, fromEmail, fromName, useTLS } = body;

    if (!smtpHost || !smtpUser || !smtpPass || !fromEmail) {
      return NextResponse.json(
        { success: false, message: "请填写必要的配置项" },
        { status: 400 }
      );
    }

    // 检查是否是第一个配置
    const count = await db.emailConfig.count();
    const isDefault = count === 0;

    const config = await db.emailConfig.create({
      data: {
        name: name || "邮件配置",
        smtpHost,
        smtpPort: smtpPort || 465,
        smtpUser,
        smtpPass,
        fromEmail,
        fromName,
        useTLS: useTLS ?? true,
        isDefault,
      },
    });

    return NextResponse.json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error("Create email config error:", error);
    return NextResponse.json(
      { success: false, message: "创建邮件配置失败" },
      { status: 500 }
    );
  }
}
