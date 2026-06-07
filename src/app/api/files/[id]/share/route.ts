import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import crypto from "crypto"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const document = await db.document.findUnique({
      where: { id, ownerId: userId },
      select: {
        id: true,
        isShared: true,
        shareToken: true,
        shareRole: true,
      }
    })

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    return NextResponse.json(document)
  } catch (error) {
    console.error("GET /api/files/[id]/share error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await req.json()
    const { isShared, shareRole } = body

    // Verify ownership
    const existing = await db.document.findUnique({
      where: { id, ownerId: userId }
    })

    if (!existing) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    // Generate token if sharing is being enabled and none exists
    let shareToken = existing.shareToken
    if (isShared && !shareToken) {
      shareToken = crypto.randomUUID()
    }

    const updated = await db.document.update({
      where: { id },
      data: {
        isShared: isShared ?? existing.isShared,
        shareRole: shareRole ?? existing.shareRole,
        shareToken,
      },
      select: {
        id: true,
        isShared: true,
        shareToken: true,
        shareRole: true,
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("POST /api/files/[id]/share error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
