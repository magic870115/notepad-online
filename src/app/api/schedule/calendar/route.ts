import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { computeRunsInRange, runDateKeyTime } from "@/lib/schedule/cron"
import { expandBlock } from "@/lib/schedule/blocks"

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

    const [todos, events, reminders, blocks] = await Promise.all([
      db.todo.findMany({
        where: { ownerId: userId, planStart: { gte: from, lte: to } },
        orderBy: { planStart: "asc" },
      }),
      db.event.findMany({
        where: { ownerId: userId, occurredAt: { gte: from, lte: to } },
        orderBy: { occurredAt: "asc" },
      }),
      db.reminder.findMany({ where: { ownerId: userId, enabled: true } }),
      db.block.findMany({
        where: { ownerId: userId },
        include: { category: { select: { activeStart: true, activeEnd: true } }, completions: { select: { date: true } } },
      }),
    ])

    const blockInstances = blocks.flatMap((b) => expandBlock(b, from, to))

    const p = (n: number) => String(n).padStart(2, "0")
    type RInst = { reminderId: string; title: string; categoryId: string | null; dateKey: string; time: string; id?: string; iso?: string; cron?: string }
    const reminderInstances = reminders.flatMap((r): RInst[] => {
      // 一次性提醒:落在区间内则作为可拖动实例(带 id + iso)
      if (r.remindAt) {
        if (r.remindAt < from || r.remindAt > to) return []
        const d = r.remindAt
        return [{
          reminderId: r.id,
          title: r.title,
          categoryId: r.categoryId,
          dateKey: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
          time: `${p(d.getHours())}:${p(d.getMinutes())}`,
          id: r.id,
          iso: r.remindAt.toISOString(),
        }]
      }
      // 周期提醒:按 cron 在区间内展开(不可拖动改期)
      if (!r.cronExpr) return []
      let runs: Date[] = []
      try {
        runs = computeRunsInRange(r.cronExpr, from, to)
      } catch {
        runs = []
      }
      return runs.map((d) => {
        // toDate() 是真实 UTC 瞬间,按目标时区取墙钟日期/时间
        const { dateKey, time } = runDateKeyTime(d)
        // 带 id + cron:客户端可拖动以调整 cron 段
        return { reminderId: r.id, title: r.title, categoryId: r.categoryId, dateKey, time, id: r.id, cron: r.cronExpr ?? undefined }
      })
    })

    return NextResponse.json({ todos, events, reminderInstances, blockInstances })
  } catch (error) {
    console.error("GET /api/schedule/calendar error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
