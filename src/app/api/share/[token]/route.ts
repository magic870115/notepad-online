import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params
    const body = await req.json()
    const { contentJson } = body

    if (!token) {
      return NextResponse.json({ error: "Missing token" }, { status: 400 })
    }

    // Retrieve document to verify isShared and shareRole
    const existing = await db.document.findFirst({
      where: { shareToken: token, isShared: true }
    })

    if (!existing) {
      return NextResponse.json({ error: "Document not found or sharing disabled" }, { status: 404 })
    }

    if (existing.shareRole !== "EDITOR") {
      return NextResponse.json({ error: "Unauthorized: Read-only access" }, { status: 403 })
    }

    // Update document content
    const updated = await db.document.update({
      where: { id: existing.id },
      data: {
        contentJson: typeof contentJson === 'string' ? contentJson : JSON.stringify(contentJson),
        updatedAt: new Date()
      }
    })

    return NextResponse.json({ success: true, id: updated.id })
  } catch (error) {
    console.error("PATCH /api/share/[token] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
