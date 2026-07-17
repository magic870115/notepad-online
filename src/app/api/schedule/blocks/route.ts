import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import type { Prisma } from "@prisma/client"

const RECUR = ["once", "weekly", "monthly"]

// GET /api/schedule/blocks?categoryId — 列出重复块(可含子块打卡记录)
export async function GET(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const categoryId = searchParams.get("categoryId")
    const where: Prisma.BlockWhereInput = { ownerId: userId }
    if (categoryId) where.categoryId = categoryId

    const blocks = await db.block.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { completions: { select: { date: true } } },
    })
    return NextResponse.json({ blocks })
  } catch (error) {
    console.error("GET /api/schedule/blocks error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/blocks
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    const recurType = body?.recurType
    if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 })
    if (!RECUR.includes(recurType)) return NextResponse.json({ error: "recurType must be once|weekly|monthly" }, { status: 400 })
    if (recurType === "once" && !body?.startAt) return NextResponse.json({ error: "startAt required for once" }, { status: 400 })

    const block = await db.block.create({
      data: {
        title,
        recurType,
        startAt: body?.startAt ? new Date(body.startAt) : null,
        weekdays: typeof body?.weekdays === "string" ? body.weekdays : null,
        dayOfMonth: Number.isFinite(body?.dayOfMonth) ? body.dayOfMonth : null,
        startMinute: Number.isFinite(body?.startMinute) ? body.startMinute : null,
        durationMin: Number.isFinite(body?.durationMin) ? body.durationMin : 60,
        checkable: Boolean(body?.checkable),
        color: typeof body?.color === "string" && body.color.trim() ? body.color.trim() : null,
        categoryId: body?.categoryId || null,
        templateId: body?.templateId || null,
        ownerId: userId,
      },
    })
    return NextResponse.json({ block }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/blocks error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
