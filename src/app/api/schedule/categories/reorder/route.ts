import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"

// POST /api/schedule/categories/reorder — { ids: string[] } 按传入顺序重排 sortOrder
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const body = await req.json().catch(() => null)
    const ids: unknown = body?.ids
    if (!Array.isArray(ids) || ids.some((x) => typeof x !== "string")) {
      return NextResponse.json({ error: "ids must be string[]" }, { status: 400 })
    }

    // 逐条按新序号更新(作用域 ownerId 防越权)
    await db.$transaction(
      (ids as string[]).map((id, index) =>
        db.category.updateMany({ where: { id, ownerId: userId }, data: { sortOrder: index } })
      )
    )

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("POST /api/schedule/categories/reorder error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
