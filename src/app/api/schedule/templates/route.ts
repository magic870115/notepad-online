import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import type { Prisma, TemplateType } from "@prisma/client"

const VALID_TYPES: TemplateType[] = ["TODO", "REMINDER", "EVENT"]

// GET /api/schedule/templates?type — 模板库
export async function GET(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const type = searchParams.get("type") as TemplateType | null

    const where: Prisma.TemplateWhereInput = { ownerId: userId }
    if (type && VALID_TYPES.includes(type)) where.type = type

    const templates = await db.template.findMany({ where, orderBy: { createdAt: "asc" } })
    return NextResponse.json({ templates })
  } catch (error) {
    console.error("GET /api/schedule/templates error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

// POST /api/schedule/templates — { type, name, payload }
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await checkAndSyncUser()

    const body = await req.json().catch(() => null)
    const type = body?.type as TemplateType
    const name = typeof body?.name === "string" ? body.name.trim() : ""
    if (!VALID_TYPES.includes(type))
      return NextResponse.json({ error: "type must be TODO|REMINDER|EVENT" }, { status: 400 })
    if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 })

    const template = await db.template.create({
      data: {
        type,
        name,
        payload: (body?.payload ?? {}) as Prisma.InputJsonValue,
        ownerId: userId,
      },
    })
    return NextResponse.json({ template }, { status: 201 })
  } catch (error) {
    console.error("POST /api/schedule/templates error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
