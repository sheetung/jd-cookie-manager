import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// 从青龙面板同步 Cookie
export async function POST() {
  try {
    const qlConfigs = await db.qinglongConfig.findMany({
      where: { isActive: true },
    });

    if (qlConfigs.length === 0) {
      return NextResponse.json(
        { success: false, message: "没有可用的青龙配置" },
        { status: 400 }
      );
    }

    let added = 0;
    let updated = 0;

    for (const ql of qlConfigs) {
      try {
        // 获取 Token
        const tokenRes = await fetch(`${ql.host}/open/auth/token?client_id=${ql.clientId}&client_secret=${ql.clientSecret}`, {
          method: "GET",
        });
        
        if (!tokenRes.ok) continue;

        const tokenData = await tokenRes.json();
        if (tokenData.code !== 200) continue;

        const token = tokenData.data.token;

        // 获取环境变量
        const envsRes = await fetch(`${ql.host}/open/envs?searchValue=JD_COOKIE`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        });

        if (!envsRes.ok) continue;

        const envsData = await envsRes.json();
        const cookies = envsData.data?.filter((env: { name: string }) => env.name === "JD_COOKIE") || [];

        for (const env of cookies) {
          const { value, id } = env;
          
          // 解析 pt_pin 和 pt_key
          const ptPinMatch = value.match(/pt_pin=([^;]+)/);
          const ptKeyMatch = value.match(/pt_key=([^;]+)/);

          if (ptPinMatch && ptKeyMatch) {
            const ptPin = ptPinMatch[1];
            const ptKey = ptKeyMatch[1];

            // 检查是否已存在
            const existing = await db.jDCookie.findUnique({
              where: { ptPin },
            });

            if (existing) {
              // 更新
              await db.jDCookie.update({
                where: { ptPin },
                data: {
                  ptKey,
                  qlEnvId: String(id),
                  lastUpdateTime: new Date(),
                },
              });
              updated++;
            } else {
              // 新增
              await db.jDCookie.create({
                data: {
                  ptPin,
                  ptKey,
                  qlEnvId: String(id),
                  status: "unknown",
                },
              });
              added++;
            }
          }
        }
      } catch (error) {
        console.error(`Sync from ${ql.name} error:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        added,
        updated,
      },
    });
  } catch (error) {
    console.error("Sync from qinglong error:", error);
    return NextResponse.json(
      { success: false, message: "从青龙同步失败" },
      { status: 500 }
    );
  }
}
