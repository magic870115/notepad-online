import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"

// PATCH /api/schedule/todos/[id] — 部分更新
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const body = await req.json().catch(() => null)

    const data: Prisma.TodoUncheckedUpdateManyInput = {}
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim()
    if (body?.planStart) data.planStart = new Date(body.planStart)
    if ("planEnd" in (body ?? {})) data.planEnd = body.planEnd ? new Date(body.planEnd) : null
    if ("categoryId" in (body ?? {})) data.categoryId = body.categoryId || null
    if (typeof body?.done === "boolean") data.done = body.done
    if (Number.isFinite(body?.sortOrder)) data.sortOrder = body.sortOrder
    if (Object.keys(data).length === 0)
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })

    const result = await db.todo.updateMany({ where: { id, ownerId: userId }, data })
    if (result.count === 0) return NextResponse.json({ error: "Todo not found" }, { status: 404 })

    const todo = await db.todo.findUnique({ where: { id } })
    return NextResponse.json({ todo })
  } catch (error) {
    console.error("PATCH /api/schedule/todos/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// DELETE /api/schedule/todos/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const result = await db.todo.deleteMany({ where: { id, ownerId: userId } })
    if (result.count === 0) return NextResponse.json({ error: "Todo not found" }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("DELETE /api/schedule/todos/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
