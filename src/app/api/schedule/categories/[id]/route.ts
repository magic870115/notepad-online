import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"

// PATCH /api/schedule/categories/[id] — 更新分类 { name?, color?, parentId?, activeStart?, activeEnd?, cadence? }
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await req.json().catch(() => null)

    const data: Prisma.CategoryUncheckedUpdateManyInput = {}
    if (typeof body?.name === "string" && body.name.trim()) data.name = body.name.trim()
    if (typeof body?.color === "string" && body.color.trim()) data.color = body.color.trim()
    if ("parentId" in (body ?? {})) data.parentId = body.parentId && body.parentId !== id ? body.parentId : null
    if ("activeStart" in (body ?? {})) data.activeStart = body.activeStart ? new Date(body.activeStart) : null
    if ("activeEnd" in (body ?? {})) data.activeEnd = body.activeEnd ? new Date(body.activeEnd) : null
    if ("cadence" in (body ?? {})) data.cadence = body.cadence === "week" || body.cadence === "month" ? body.cadence : null
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })
    }

    // updateMany 以 ownerId 作用域,防止越权修改他人分类
    const result = await db.category.updateMany({
      where: { id, ownerId: userId },
      data,
    })
    if (result.count === 0) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    const category = await db.category.findUnique({ where: { id } })
    return NextResponse.json({ category })
  } catch (error) {
    console.error("PATCH /api/schedule/categories/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// DELETE /api/schedule/categories/[id] — 删除分类(关联的待办/提醒/事件的 categoryId 置空)
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const result = await db.category.deleteMany({
      where: { id, ownerId: userId },
    })
    if (result.count === 0) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("DELETE /api/schedule/categories/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
