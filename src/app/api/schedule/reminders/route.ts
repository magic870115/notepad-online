import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import { isValidCron } from "@/lib/schedule/cron"

// GET /api/schedule/reminders — 提醒规则列表
export async function GET() {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const reminders = await db.reminder.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json({ reminders })
  } catch (error) {
    console.error("GET /api/schedule/reminders error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/reminders — { title, cronExpr, enabled?, categoryId?, webhookUrl? }
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 })

    // 二选一:一次性日期 remindAt,或周期 cronExpr
    const cronExpr = typeof body?.cronExpr === "string" ? body.cronExpr.trim() : ""
    const hasRemindAt = Boolean(body?.remindAt)
    if (hasRemindAt) {
      // 一次性提醒
    } else if (!cronExpr || !isValidCron(cronExpr)) {
      return NextResponse.json({ error: "请提供有效的 cron 表达式或提醒日期" }, { status: 400 })
    }

    const reminder = await db.reminder.create({
      data: {
        title,
        cronExpr: hasRemindAt ? null : cronExpr,
        remindAt: hasRemindAt ? new Date(body.remindAt) : null,
        enabled: body?.enabled === undefined ? true : Boolean(body.enabled),
        categoryId: body?.categoryId || null,
        webhookUrl: typeof body?.webhookUrl === "string" && body.webhookUrl.trim() ? body.webhookUrl.trim() : null,
        ownerId: userId,
      },
    })
    return NextResponse.json({ reminder }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/reminders error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
