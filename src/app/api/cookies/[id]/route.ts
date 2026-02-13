import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 更新 Cookie
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { ptKey } = body;

    if (!ptKey) {
      return NextResponse.json(
        { success: false, message: "ptKey 不能为空" },
        { status: 400 }
      );
    }

    // 获取旧的 Cookie 信息
    const oldCookie = await db.jDCookie.findUnique({
      where: { id },
    });

    if (!oldCookie) {
      return NextResponse.json(
        { success: false, message: "Cookie 不存在" },
        { status: 404 }
      );
    }

    // 更新 Cookie
    const cookie = await db.jDCookie.update({
      where: { id },
      data: {
        ptKey,
        lastUpdateTime: new Date(),
        status: "unknown", // 更新后状态变为未知，等待检测
      },
    });

    // 记录更新日志
    await db.cookieUpdateLog.create({
      data: {
        cookieId: id,
        oldStatus: oldCookie.status,
        newStatus: "unknown",
        success: true,
        message: "Cookie 更新成功",
        clientIp: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
      },
    });

    // 同步到青龙面板
    try {
      const qlConfigs = await db.qinglongConfig.findMany({
        where: { isActive: true },
      });

      for (const ql of qlConfigs) {
        await syncToQinglong(ql, cookie);
      }
    } catch (syncError) {
      console.error("Sync to qinglong error:", syncError);
    }

    return NextResponse.json({
      success: true,
      data: cookie,
    });
  } catch (error) {
    console.error("Update cookie error:", error);
    return NextResponse.json(
      { success: false, message: "更新 Cookie 失败" },
      { status: 500 }
    );
  }
}

// 删除 Cookie
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await db.jDCookie.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "删除成功",
    });
  } catch (error) {
    console.error("Delete cookie error:", error);
    return NextResponse.json(
      { success: false, message: "删除 Cookie 失败" },
      { status: 500 }
    );
  }
}

// 同步到青龙面板
async function syncToQinglong(ql: { host: string; clientId: string; clientSecret: string }, cookie: { ptPin: string; ptKey: string }) {
  try {
    // 获取 Token
    const tokenRes = await fetch(`${ql.host}/open/auth/token?client_id=${ql.clientId}&client_secret=${ql.clientSecret}`, {
      method: "GET",
    });
    
    if (!tokenRes.ok) {
      throw new Error("获取青龙 Token 失败");
    }

    const tokenData = await tokenRes.json();
    if (tokenData.code !== 200) {
      throw new Error(tokenData.message || "获取青龙 Token 失败");
    }

    const token = tokenData.data.token;

    // 查询现有环境变量
    const envsRes = await fetch(`${ql.host}/open/envs?searchValue=JD_COOKIE`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });

    if (!envsRes.ok) {
      throw new Error("获取青龙环境变量失败");
    }

    const envsData = await envsRes.json();
    const existingEnv = envsData.data?.find((env: { name: string; value: string }) => 
      env.name === "JD_COOKIE" && env.value.includes(cookie.ptPin)
    );

    const cookieValue = `pt_key=${cookie.ptKey};pt_pin=${cookie.ptPin};`;

    if (existingEnv) {
      // 更新现有环境变量
      await fetch(`${ql.host}/open/envs`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: existingEnv.id,
          name: "JD_COOKIE",
          value: cookieValue,
        }),
      });
    } else {
      // 创建新环境变量
      await fetch(`${ql.host}/open/envs`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([{
          name: "JD_COOKIE",
          value: cookieValue,
        }]),
      });
    }
  } catch (error) {
    console.error("Sync to qinglong error:", error);
    throw error;
  }
}
