import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import type { Prisma } from "@prisma/client"
import type { DocumentContent } from "@/types"

type SortOrderUpdate = {
  id: string
  sortOrder: number
}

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
      include: {
        owner: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    if (document.type === "FOLDER") {
      return NextResponse.json({
        node: {
          id: document.id,
          name: document.name,
          type: "folder",
          sortOrder: document.sortOrder
        },
        content: null
      })
    }

    // 解析 contentJson 为前端可识别的格式
    let content: DocumentContent | { type: string | undefined; content: string } | null = null
    const rawContent = document.contentJson || ""

    try {
      if (document.fileType === "word") {
        content = {
          type: "word",
          content: rawContent ? JSON.parse(rawContent) : { title: document.name, paragraphs: [] }
        }
      } else if (document.fileType === "excel") {
        content = {
          type: "excel",
          content: rawContent ? JSON.parse(rawContent) : { headers: [], rows: [] }
        }
      } else if (document.fileType === "markdown") {
        content = {
          type: "markdown",
          content: { source: rawContent }
        }
      } else if (document.fileType === "text") {
        content = {
          type: "text",
          content: rawContent
        }
      }
    } catch (parseError) {
      console.error("Failed to parse contentJson for doc", id, parseError)
      // 回退方案
      content = {
        type: document.fileType?.toLowerCase(),
        content: rawContent
      }
    }

    return NextResponse.json({
      node: {
        id: document.id,
        name: document.name,
        type: "file",
        fileType: document.fileType?.toLowerCase(),
        sortOrder: document.sortOrder,
        createdAt: document.createdAt.toISOString(),
        updatedAt: document.updatedAt.toISOString(),
        ownerName: document.owner?.name || document.owner?.email || "Owner"
      },
      content
    })
  } catch (error) {
    console.error("GET /api/files/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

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
    const body = await req.json()
    const { name, parentId, action, contentJson, sortOrderUpdates } = body

    // 检查文档所属权
    const existing = await db.document.findUnique({
      where: { id, ownerId: userId }
    })

    if (!existing) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    // 复制 (Duplicate) 操作
    if (action === "duplicate") {
      const lastSibling = await db.document.findFirst({
        where: {
          ownerId: userId,
          parentId: existing.parentId,
        },
        orderBy: [
          { sortOrder: 'desc' },
          { createdAt: 'desc' }
        ],
        select: { sortOrder: true }
      })

      const copyDoc = await db.document.create({
        data: {
          name: `${existing.name} (Copy)`,
          type: existing.type,
          fileType: existing.fileType,
          parentId: existing.parentId,
          ownerId: userId,
          contentJson: existing.contentJson,
          yDocUpdate: existing.yDocUpdate,
          sortOrder: (lastSibling?.sortOrder ?? -1) + 1,
        }
      })
      return NextResponse.json({
        id: copyDoc.id,
        name: copyDoc.name,
        type: copyDoc.type.toLowerCase(),
        fileType: copyDoc.fileType ? copyDoc.fileType.toLowerCase() : undefined,
        sortOrder: copyDoc.sortOrder,
        expanded: copyDoc.type === "FOLDER" ? true : undefined
      })
    }

    // 重命名 or 移动位置 or 更新内容
    const updateData: Prisma.DocumentUncheckedUpdateInput = {}
    if (name !== undefined) updateData.name = name
    if (parentId !== undefined) updateData.parentId = parentId || null
    if (contentJson !== undefined) {
      updateData.contentJson = typeof contentJson === 'string' ? contentJson : JSON.stringify(contentJson)
    }

    const normalizedSortUpdates = Array.isArray(sortOrderUpdates)
      ? sortOrderUpdates
          .filter((item): item is SortOrderUpdate => item && typeof item.id === 'string' && Number.isFinite(item.sortOrder))
          .map((item) => ({ id: item.id, sortOrder: Number(item.sortOrder) }))
      : []

    if (normalizedSortUpdates.length > 0) {
      const updateIds = Array.from(new Set(normalizedSortUpdates.map((item) => item.id)))
      const ownedCount = await db.document.count({
        where: {
          ownerId: userId,
          id: { in: updateIds }
        }
      })

      if (ownedCount !== updateIds.length) {
        return NextResponse.json({ error: "Invalid sort order updates" }, { status: 400 })
      }
    }

    await db.$transaction(async (tx) => {
      if (Object.keys(updateData).length > 0) {
        await tx.document.update({
          where: { id },
          data: updateData
        })
      }

      for (const item of normalizedSortUpdates) {
        await tx.document.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder }
        })
      }
    })

    const updated = await db.document.findUniqueOrThrow({
      where: { id }
    })

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      type: updated.type.toLowerCase(),
      fileType: updated.fileType ? updated.fileType.toLowerCase() : undefined,
      sortOrder: updated.sortOrder,
      expanded: updated.type === "FOLDER" ? true : undefined
    })
  } catch (error) {
    console.error("PATCH /api/files/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const existing = await db.document.findUnique({
      where: { id, ownerId: userId }
    })

    if (!existing) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    await db.document.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE /api/files/[id] error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
