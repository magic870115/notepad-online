import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"

// PATCH /api/schedule/goals/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const body = await req.json().catch(() => null)

    const data: Prisma.GoalUncheckedUpdateManyInput = {}
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim()
    if (body?.startAt) data.startAt = new Date(body.startAt)
    if (body?.endAt) data.endAt = new Date(body.endAt)
    if (typeof body?.isMilestone === "boolean") data.isMilestone = body.isMilestone
    if (Number.isFinite(body?.progress)) data.progress = Math.max(0, Math.min(100, body.progress))
    if ("categoryId" in (body ?? {})) data.categoryId = body.categoryId || null
    if ("parentId" in (body ?? {})) data.parentId = body.parentId || null
    if (Number.isFinite(body?.sortOrder)) data.sortOrder = body.sortOrder
    if (Object.keys(data).length === 0)
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })

    const result = await db.goal.updateMany({ where: { id, ownerId: userId }, data })
    if (result.count === 0) return NextResponse.json({ error: "Goal not found" }, { status: 404 })

    const goal = await db.goal.findUnique({ where: { id } })
    return NextResponse.json({ goal })
  } catch (error) {
    console.error("PATCH /api/schedule/goals/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// DELETE /api/schedule/goals/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const result = await db.goal.deleteMany({ where: { id, ownerId: userId } })
    if (result.count === 0) return NextResponse.json({ error: "Goal not found" }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("DELETE /api/schedule/goals/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
