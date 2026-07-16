import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { computeRunsInRange } from "@/lib/schedule/cron"

// GET /api/schedule/calendar?from&to
// 聚合待办 + 事件 + 提醒(在区间内展开的触发实例),供日历叠加渲染。
export async function GET(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const fromStr = searchParams.get("from")
    const toStr = searchParams.get("to")
    if (!fromStr || !toStr)
      return NextResponse.json({ error: "from & to are required" }, { status: 400 })
    const from = new Date(fromStr)
    const to = new Date(toStr)

    const [todos, events, reminders] = await Promise.all([
      db.todo.findMany({
        where: { ownerId: userId, planStart: { gte: from, lte: to } },
        orderBy: { planStart: "asc" },
      }),
      db.event.findMany({
        where: { ownerId: userId, occurredAt: { gte: from, lte: to } },
        orderBy: { occurredAt: "asc" },
      }),
      db.reminder.findMany({ where: { ownerId: userId, enabled: true } }),
    ])

    // 将启用中的提醒在区间内展开为触发实例
    const reminderInstances = reminders.flatMap((r) => {
      let runs: Date[] = []
      try {
        runs = computeRunsInRange(r.cronExpr, from, to)
      } catch {
        runs = []
      }
      return runs.map((d) => {
        // d 的 UTC 字段即为目标时区墙钟,直接取出为干净的日期键与时间
        const p = (n: number) => String(n).padStart(2, "0")
        const dateKey = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`
        const time = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`
        return { reminderId: r.id, title: r.title, categoryId: r.categoryId, dateKey, time }
      })
    })

    return NextResponse.json({ todos, events, reminderInstances })
  } catch (error) {
    console.error("GET /api/schedule/calendar error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
