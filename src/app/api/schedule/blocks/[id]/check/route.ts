import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"

// POST /api/schedule/blocks/[id]/check — 切换某天打卡 { date: 'yyyy-MM-dd' }
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const body = await req.json().catch(() => null)
    const date = typeof body?.date === "string" ? body.date : ""
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "date must be yyyy-MM-dd" }, { status: 400 })

    // 归属校验
    const block = await db.block.findFirst({ where: { id, ownerId: userId }, select: { id: true } })
    if (!block) return NextResponse.json({ error: "Block not found" }, { status: 404 })

    const existing = await db.blockCompletion.findUnique({ where: { blockId_date: { blockId: id, date } } })
    if (existing) {
      await db.blockCompletion.delete({ where: { id: existing.id } })
      return NextResponse.json({ done: false })
    }
    await db.blockCompletion.create({ data: { blockId: id, date, ownerId: userId } })
    return NextResponse.json({ done: true })
  } catch (error) {
    console.error("POST /api/schedule/blocks/[id]/check error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
