import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 删除邮件配置
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await db.emailConfig.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "删除成功",
    });
  } catch (error) {
    console.error("Delete email config error:", error);
    return NextResponse.json(
      { success: false, message: "删除邮件配置失败" },
      { status: 500 }
    );
  }
}
