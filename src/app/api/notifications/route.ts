import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 添加通知绑定
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { cookieId, email, notifyOnInvalid, notifyOnExpiring, notifyOnUpdate } = body;

    if (!cookieId || !email) {
      return NextResponse.json(
        { success: false, message: "请填写必要的信息" },
        { status: 400 }
      );
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, message: "邮箱格式不正确" },
        { status: 400 }
      );
    }

    // 检查 Cookie 是否存在
    const cookie = await db.jDCookie.findUnique({
      where: { id: cookieId },
    });

    if (!cookie) {
      return NextResponse.json(
        { success: false, message: "Cookie 不存在" },
        { status: 404 }
      );
    }

    // 检查是否已绑定
    const existing = await db.notificationBinding.findFirst({
      where: {
        cookieId,
        email,
      },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "该邮箱已绑定此 Cookie" },
        { status: 400 }
      );
    }

    const binding = await db.notificationBinding.create({
      data: {
        cookieId,
        email,
        notifyOnInvalid: notifyOnInvalid ?? true,
        notifyOnExpiring: notifyOnExpiring ?? true,
        notifyOnUpdate: notifyOnUpdate ?? true,
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: binding,
    });
  } catch (error) {
    console.error("Create notification binding error:", error);
    return NextResponse.json(
      { success: false, message: "创建通知绑定失败" },
      { status: 500 }
    );
  }
}
