import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { triggerReminder } from "@/lib/schedule/trigger"

// POST /api/schedule/reminders/[id]/trigger — 手动触发一次(P7 预留出口)
// 后续后台调度进程也可复用 triggerReminder()。
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const reminder = await db.reminder.findFirst({ where: { id, ownerId: userId } })
    if (!reminder) return NextResponse.json({ error: "Reminder not found" }, { status: 404 })

    const result = await triggerReminder(reminder)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    console.error("POST /api/schedule/reminders/[id]/trigger error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
