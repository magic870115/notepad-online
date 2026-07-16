import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"
import { isValidCron } from "@/lib/schedule/cron"

// PATCH /api/schedule/reminders/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const body = await req.json().catch(() => null)

    const data: Prisma.ReminderUncheckedUpdateManyInput = {}
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim()
    // 切到周期模式:设 cronExpr、清 remindAt
    if (typeof body?.cronExpr === "string" && body.cronExpr.trim()) {
      if (!isValidCron(body.cronExpr.trim()))
        return NextResponse.json({ error: "无效的 cron 表达式" }, { status: 400 })
      data.cronExpr = body.cronExpr.trim()
      data.remindAt = null
    }
    // 切到一次性 / 拖动改期:设 remindAt、清 cronExpr
    if ("remindAt" in (body ?? {}) && body.remindAt) {
      data.remindAt = new Date(body.remindAt)
      data.cronExpr = null
    }
    if (typeof body?.enabled === "boolean") data.enabled = body.enabled
    if ("categoryId" in (body ?? {})) data.categoryId = body.categoryId || null
    if ("webhookUrl" in (body ?? {})) data.webhookUrl = body.webhookUrl ? String(body.webhookUrl).trim() : null
    if (Object.keys(data).length === 0)
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })

    const result = await db.reminder.updateMany({ where: { id, ownerId: userId }, data })
    if (result.count === 0) return NextResponse.json({ error: "Reminder not found" }, { status: 404 })

    const reminder = await db.reminder.findUnique({ where: { id } })
    return NextResponse.json({ reminder })
  } catch (error) {
    console.error("PATCH /api/schedule/reminders/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// DELETE /api/schedule/reminders/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const result = await db.reminder.deleteMany({ where: { id, ownerId: userId } })
    if (result.count === 0) return NextResponse.json({ error: "Reminder not found" }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("DELETE /api/schedule/reminders/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
