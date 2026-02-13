import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 获取所有 Cookie
export async function GET() {
  try {
    const cookies = await db.jDCookie.findMany({
      include: {
        notifications: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    
    return NextResponse.json({
      success: true,
      data: cookies,
    });
  } catch (error) {
    console.error("Get cookies error:", error);
    return NextResponse.json(
      { success: false, message: "获取 Cookie 列表失败" },
      { status: 500 }
    );
  }
}

// 添加 Cookie
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ptPin, ptKey, nickname, remark } = body;

    if (!ptPin || !ptKey) {
      return NextResponse.json(
        { success: false, message: "ptPin 和 ptKey 不能为空" },
        { status: 400 }
      );
    }

    // 检查是否已存在
    const existing = await db.jDCookie.findUnique({
      where: { ptPin },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "该 ptPin 已存在" },
        { status: 400 }
      );
    }

    const cookie = await db.jDCookie.create({
      data: {
        ptPin,
        ptKey,
        nickname,
        remark,
        status: "unknown",
      },
    });

    return NextResponse.json({
      success: true,
      data: cookie,
    });
  } catch (error) {
    console.error("Create cookie error:", error);
    return NextResponse.json(
      { success: false, message: "创建 Cookie 失败" },
      { status: 500 }
    );
  }
}
