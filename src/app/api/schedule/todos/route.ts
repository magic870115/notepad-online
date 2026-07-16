import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import type { Prisma } from "@prisma/client"

// GET /api/schedule/todos?from&to&categoryId — 列出待办(可按时间窗与分类过滤)
export async function GET(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")
    const categoryId = searchParams.get("categoryId")

    const where: Prisma.TodoWhereInput = { ownerId: userId }
    if (from || to) {
      where.planStart = {}
      if (from) where.planStart.gte = new Date(from)
      if (to) where.planStart.lte = new Date(to)
    }
    if (categoryId) where.categoryId = categoryId

    const todos = await db.todo.findMany({
      where,
      orderBy: [{ planStart: "asc" }, { sortOrder: "asc" }],
    })
    return NextResponse.json({ todos })
  } catch (error) {
    console.error("GET /api/schedule/todos error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/todos — { title, planStart, planEnd?, categoryId?, done?, sortOrder? }
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 })
    if (!body?.planStart) return NextResponse.json({ error: "planStart is required" }, { status: 400 })

    const todo = await db.todo.create({
      data: {
        title,
        planStart: new Date(body.planStart),
        planEnd: body.planEnd ? new Date(body.planEnd) : null,
        categoryId: body.categoryId || null,
        done: Boolean(body.done),
        sortOrder: Number.isFinite(body.sortOrder) ? body.sortOrder : 0,
        ownerId: userId,
      },
    })
    return NextResponse.json({ todo }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/todos error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
