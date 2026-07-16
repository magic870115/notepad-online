import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import type { Prisma } from "@prisma/client"

// GET /api/schedule/events?from&to&categoryId — 事件列表(时间线倒序)
export async function GET(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")
    const categoryId = searchParams.get("categoryId")

    const where: Prisma.EventWhereInput = { ownerId: userId }
    if (from || to) {
      where.occurredAt = {}
      if (from) where.occurredAt.gte = new Date(from)
      if (to) where.occurredAt.lte = new Date(to)
    }
    if (categoryId) where.categoryId = categoryId

    const events = await db.event.findMany({ where, orderBy: { occurredAt: "desc" } })
    return NextResponse.json({ events })
  } catch (error) {
    console.error("GET /api/schedule/events error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/events — { title, occurredAt?, log?, categoryId? }
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 })

    const event = await db.event.create({
      data: {
        title,
        occurredAt: body?.occurredAt ? new Date(body.occurredAt) : new Date(),
        log: typeof body?.log === "string" && body.log.trim() ? body.log.trim() : null,
        categoryId: body?.categoryId || null,
        ownerId: userId,
      },
    })
    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/events error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
