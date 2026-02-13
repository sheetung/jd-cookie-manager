import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// 获取更新日志
export async function GET() {
  try {
    const logs = await db.cookieUpdateLog.findMany({
      orderBy: {
        updatedAt: "desc",
      },
      take: 100,
    });
    
    return NextResponse.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    console.error("Get update logs error:", error);
    return NextResponse.json(
      { success: false, message: "获取更新日志失败" },
      { status: 500 }
    );
  }
}
