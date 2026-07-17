import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"

// PATCH /api/schedule/blocks/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const body = await req.json().catch(() => null)
    const has = (k: string) => k in (body ?? {})

    const data: Prisma.BlockUncheckedUpdateManyInput = {}
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim()
    if (["once", "weekly", "monthly"].includes(body?.recurType)) data.recurType = body.recurType
    if (has("startAt")) data.startAt = body.startAt ? new Date(body.startAt) : null
    if (has("weekdays")) data.weekdays = body.weekdays || null
    if (has("dayOfMonth")) data.dayOfMonth = Number.isFinite(body.dayOfMonth) ? body.dayOfMonth : null
    if (has("startMinute")) data.startMinute = Number.isFinite(body.startMinute) ? body.startMinute : null
    if (Number.isFinite(body?.durationMin)) data.durationMin = body.durationMin
    if (typeof body?.checkable === "boolean") data.checkable = body.checkable
    if (has("color")) data.color = body.color ? String(body.color) : null
    if (has("categoryId")) data.categoryId = body.categoryId || null
    if (Number.isFinite(body?.sortOrder)) data.sortOrder = body.sortOrder
    if (Object.keys(data).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 })

    const result = await db.block.updateMany({ where: { id, ownerId: userId }, data })
    if (result.count === 0) return NextResponse.json({ error: "Block not found" }, { status: 404 })

    const block = await db.block.findUnique({ where: { id }, include: { completions: { select: { date: true } } } })
    return NextResponse.json({ block })
  } catch (error) {
    console.error("PATCH /api/schedule/blocks/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// DELETE /api/schedule/blocks/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const result = await db.block.deleteMany({ where: { id, ownerId: userId } })
    if (result.count === 0) return NextResponse.json({ error: "Block not found" }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("DELETE /api/schedule/blocks/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
