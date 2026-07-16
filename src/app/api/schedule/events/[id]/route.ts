import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"

// PATCH /api/schedule/events/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const body = await req.json().catch(() => null)

    const data: Prisma.EventUncheckedUpdateManyInput = {}
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim()
    if (body?.occurredAt) data.occurredAt = new Date(body.occurredAt)
    if ("log" in (body ?? {})) data.log = body.log ? String(body.log) : null
    if ("categoryId" in (body ?? {})) data.categoryId = body.categoryId || null
    if (Object.keys(data).length === 0)
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })

    const result = await db.event.updateMany({ where: { id, ownerId: userId }, data })
    if (result.count === 0) return NextResponse.json({ error: "Event not found" }, { status: 404 })

    const event = await db.event.findUnique({ where: { id } })
    return NextResponse.json({ event })
  } catch (error) {
    console.error("PATCH /api/schedule/events/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// DELETE /api/schedule/events/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const result = await db.event.deleteMany({ where: { id, ownerId: userId } })
    if (result.count === 0) return NextResponse.json({ error: "Event not found" }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("DELETE /api/schedule/events/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
