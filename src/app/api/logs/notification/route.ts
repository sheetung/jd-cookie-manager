import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// 获取通知日志
export async function GET() {
  try {
    const logs = await db.notificationLog.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
    });
    
    return NextResponse.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    console.error("Get notification logs error:", error);
    return NextResponse.json(
      { success: false, message: "获取通知日志失败" },
      { status: 500 }
    );
  }
}
