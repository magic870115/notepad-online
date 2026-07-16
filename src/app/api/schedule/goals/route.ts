import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import type { Prisma } from "@prisma/client"

// GET /api/schedule/goals?from&to — 列出目标(可按区间重叠过滤)
export async function GET(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")

    const where: Prisma.GoalWhereInput = { ownerId: userId }
    // 与 [from,to] 有重叠:startAt <= to 且 endAt >= from
    if (from) where.endAt = { gte: new Date(from) }
    if (to) where.startAt = { lte: new Date(to) }

    const goals = await db.goal.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { startAt: "asc" }],
    })
    return NextResponse.json({ goals })
  } catch (error) {
    console.error("GET /api/schedule/goals error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/goals — { title, startAt, endAt, isMilestone?, progress?, categoryId?, parentId? }
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 })
    if (!body?.startAt) return NextResponse.json({ error: "startAt is required" }, { status: 400 })

    const isMilestone = Boolean(body.isMilestone)
    const startAt = new Date(body.startAt)
    const endAt = isMilestone ? startAt : (body.endAt ? new Date(body.endAt) : startAt)

    const goal = await db.goal.create({
      data: {
        title,
        startAt,
        endAt,
        isMilestone,
        progress: Number.isFinite(body.progress) ? Math.max(0, Math.min(100, body.progress)) : 0,
        categoryId: body.categoryId || null,
        parentId: body.parentId || null,
        ownerId: userId,
      },
    })
    return NextResponse.json({ goal }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/goals error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
