import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"

// GET /api/schedule/categories — 列出当前用户的全部分类
export async function GET() {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const categories = await db.category.findMany({
      where: { ownerId: userId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    })

    return NextResponse.json({ categories })
  } catch (error) {
    console.error("GET /api/schedule/categories error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/categories — 新建分类 { name, color? }
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // 确保本地 user 记录存在(分类外键依赖)
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const name = typeof body?.name === "string" ? body.name.trim() : ""
    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 })
    }
    const color = typeof body?.color === "string" && body.color.trim() ? body.color.trim() : undefined

    // 追加到末尾
    const last = await db.category.findFirst({
      where: { ownerId: userId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    })
    const sortOrder = (last?.sortOrder ?? -1) + 1

    const category = await db.category.create({
      data: {
        name,
        ...(color ? { color } : {}),
        sortOrder,
        parentId: body?.parentId || null,
        activeStart: body?.activeStart ? new Date(body.activeStart) : null,
        activeEnd: body?.activeEnd ? new Date(body.activeEnd) : null,
        cadence: body?.cadence === "week" || body?.cadence === "month" ? body.cadence : null,
        ownerId: userId,
      },
    })

    return NextResponse.json({ category }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/categories error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
