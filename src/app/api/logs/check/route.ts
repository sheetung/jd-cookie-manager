import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// 获取检测日志
export async function GET() {
  try {
    const logs = await db.cookieCheckLog.findMany({
      orderBy: {
        checkedAt: "desc",
      },
      take: 100,
    });
    
    return NextResponse.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    console.error("Get check logs error:", error);
    return NextResponse.json(
      { success: false, message: "获取检测日志失败" },
      { status: 500 }
    );
  }
}
