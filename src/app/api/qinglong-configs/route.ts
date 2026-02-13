import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 获取所有青龙配置
export async function GET() {
  try {
    const configs = await db.qinglongConfig.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
    
    return NextResponse.json({
      success: true,
      data: configs,
    });
  } catch (error) {
    console.error("Get qinglong configs error:", error);
    return NextResponse.json(
      { success: false, message: "获取青龙配置失败" },
      { status: 500 }
    );
  }
}

// 添加青龙配置
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, host, clientId, clientSecret } = body;

    if (!host || !clientId || !clientSecret) {
      return NextResponse.json(
        { success: false, message: "请填写必要的配置项" },
        { status: 400 }
      );
    }

    // 验证连接
    try {
      const tokenRes = await fetch(`${host}/open/auth/token?client_id=${clientId}&client_secret=${clientSecret}`, {
        method: "GET",
      });
      
      if (!tokenRes.ok) {
        return NextResponse.json(
          { success: false, message: "无法连接到青龙面板" },
          { status: 400 }
        );
      }

      const tokenData = await tokenRes.json();
      if (tokenData.code !== 200) {
        return NextResponse.json(
          { success: false, message: tokenData.message || "青龙面板认证失败" },
          { status: 400 }
        );
      }
    } catch {
      return NextResponse.json(
        { success: false, message: "无法连接到青龙面板，请检查地址和网络" },
        { status: 400 }
      );
    }

    const config = await db.qinglongConfig.create({
      data: {
        name: name || "青龙面板",
        host,
        clientId,
        clientSecret,
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error("Create qinglong config error:", error);
    return NextResponse.json(
      { success: false, message: "创建青龙配置失败" },
      { status: 500 }
    );
  }
}
