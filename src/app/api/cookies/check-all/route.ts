import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendCookieStatusNotification } from "@/lib/email";

// 批量检测所有 Cookie
export async function POST() {
  try {
    const cookies = await db.jDCookie.findMany();

    let valid = 0;
    let invalid = 0;

    for (const cookie of cookies) {
      try {
        // 检测 Cookie 有效性
        const checkResult = await checkCookie(cookie.ptKey, cookie.ptPin);

        // 更新 Cookie 状态
        await db.jDCookie.update({
          where: { id: cookie.id },
          data: {
            status: checkResult.status,
            lastCheckTime: new Date(),
          },
        });

        // 记录检测日志
        await db.cookieCheckLog.create({
          data: {
            cookieId: cookie.id,
            status: checkResult.status,
            message: checkResult.message,
          },
        });

        if (checkResult.status === "valid") {
          valid++;
        } else {
          invalid++;
        }

        // 如果状态变为无效，发送通知
        if (checkResult.status === "invalid" || checkResult.status === "expired") {
          await sendCookieStatusNotification({
            cookieId: cookie.id,
            ptPin: cookie.ptPin,
            nickname: cookie.nickname,
            status: checkResult.status,
          });
        }
      } catch (error) {
        console.error(`Check cookie ${cookie.ptPin} error:`, error);
        invalid++;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        total: cookies.length,
        valid,
        invalid,
      },
    });
  } catch (error) {
    console.error("Check all cookies error:", error);
    return NextResponse.json(
      { success: false, message: "批量检测失败" },
      { status: 500 }
    );
  }
}

// 检测 Cookie 有效性
async function checkCookie(ptKey: string, ptPin: string): Promise<{ status: string; message: string }> {
  try {
    const response = await fetch("https://me-api.jd.com/user_new/info/GetJDUserInfoUnion", {
      method: "GET",
      headers: {
        "Cookie": `pt_key=${ptKey};pt_pin=${ptPin};`,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://home.m.jd.com/myJd/home.action",
      },
    });

    if (!response.ok) {
      return { status: "unknown", message: `HTTP ${response.status}` };
    }

    const data = await response.json();
    
    if (data.code === "0" && data.data?.userInfo?.baseInfo) {
      return { status: "valid", message: "Cookie 有效" };
    } else if (data.msg?.includes("未登录") || data.code === "401") {
      return { status: "invalid", message: "Cookie 无效或已过期" };
    } else {
      return { status: "unknown", message: data.msg || "未知状态" };
    }
  } catch (error) {
    console.error("Check cookie error:", error);
    return { status: "unknown", message: "检测失败" };
  }
}
