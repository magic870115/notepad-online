import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { checkAndSyncUser } from "@/lib/sync-user"
import type { Document, User } from "@prisma/client"
import type { FileNode } from "@/types"

// 默认 Mock 数据源，用于新注册用户的文件树自动初始化 (Seeding)
const DEFAULT_ROADMAP = `# Q3 2026 Product Roadmap

## 🎯 Strategic Priorities

Our north star metric remains **weekly active teams**. Every feature on this roadmap must demonstrably move that number.

---

## 📊 Core Schedule & Ownership

| Deliverable | Owner | Estimated Effort | Status |
| :--- | :--- | :--- | :--- |
| Real-time Collaboration Engine | Marcus Rivera | 4 Weeks | In Progress |
| Rich Text 2.0 (Slash Menu) | Sarah Chen | 3 Weeks | Planning |
| Database Migration Script | Yuki Tanaka | 2 Weeks | Done |
| Security & Permissions Audit | Priya Patel | 2 Weeks | Reviewing |

---

## 🛠️ Architecture Flow (Mermaid)

Below is the state synchronization flowchart for Nodepad workspace data:

\`\`\`mermaid
graph TD
    A[User Types Content] --> B{Offline?}
    B -- Yes --> C[Save to local IndexedDB Queue]
    B -- No --> D[Transmit WebSocket Message]
    D --> E[Yjs CRDT Conflict Resolution]
    E --> F[Push Updates to Collaborators]
    C --> G[Reconnected? Sync back to Server]
    G --> D
\`\`\`
`

const DEFAULT_PRD = JSON.stringify({
  title: 'Product Requirements Document — Q3 Launch',
  paragraphs: [
    'This document outlines the product requirements for the Q3 2026 launch of Nodepad 2.0. The goal of this release is to establish Nodepad as the default collaborative writing tool for technical teams, competing directly with Notion and Google Docs.',
    'The core thesis is that existing tools force a choice between structured collaboration (Notion) and fluid writing (Google Docs). Nodepad 2.0 eliminates this trade-off by introducing a unified block system.',
    'The target audience for this release includes engineering leads writing technical specs, product managers drafting PRDs, and designers documenting design systems.'
  ]
})

const DEFAULT_METRICS = JSON.stringify({
  headers: ['Metric', 'Q1', 'Q2', 'Q3 (Forecast)', 'YoY Growth', 'Status'],
  rows: [
    ['Weekly Active Teams', '1,240', '1,890', '2,500', '+52%', 'On Track'],
    ['DAU/MAU Ratio', '24%', '28%', '32%', '+8pp', 'On Track'],
    ['Avg. Session Duration', '18m', '22m', '25m', '+39%', 'At Risk'],
    ['NPS Score', '42', '48', '55', '+13pts', 'On Track'],
    ['Time to First Doc', '4.2m', '3.1m', '2.0m', '-52%', 'Behind']
  ]
})

const DEFAULT_TEXT = `Nodepad Plain Text Editor v2.0
=================================

This is a beautiful plain text document that supports:
- Fast loading and responsive native text editing
- Dynamic word, line, and character counts
- Monospace typography perfect for technical notes
`

type DocumentWithOwner = Document & {
  owner?: Pick<User, "name" | "email"> | null
}

// 辅助函数：构建嵌套树状结构
function buildTree(nodes: DocumentWithOwner[], parentId: string | null = null): FileNode[] {
  return nodes
    .filter(n => n.parentId === parentId)
    .map(n => ({
      id: n.id,
      name: n.name,
      type: n.type === 'FOLDER' ? 'folder' : 'file',
      fileType: n.fileType ? n.fileType.toLowerCase() as FileNode['fileType'] : undefined,
      children: n.type === 'FOLDER' ? buildTree(nodes, n.id) : undefined,
      expanded: n.type === 'FOLDER' ? true : undefined,
      sortOrder: n.sortOrder ?? 0,
      createdAt: n.createdAt ? n.createdAt.toISOString() : undefined,
      updatedAt: n.updatedAt ? n.updatedAt.toISOString() : undefined,
      ownerName: n.owner?.name || n.owner?.email || "Owner"
    }))
}

export async function GET() {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // 同步用户
    await checkAndSyncUser()

    // 获取当前用户的所有文档
    let documents = await db.document.findMany({
      where: { ownerId: userId },
      include: {
        owner: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: [
        { sortOrder: 'asc' },
        { createdAt: 'asc' }
      ]
    })

    // 如果是新用户，自动初始化一套精美默认文件树
    if (documents.length === 0) {
      // 1. 创建 "Product" 文件夹
      const productFolder = await db.document.create({
        data: {
          name: "Product",
          type: "FOLDER",
          ownerId: userId,
          sortOrder: 0,
        }
      })

      // 2. 创建 "Design" 文件夹
      const designFolder = await db.document.create({
        data: {
          name: "Design",
          type: "FOLDER",
          ownerId: userId,
          sortOrder: 1,
        }
      })

      // 3. 在 Product 下创建文件
      await db.document.createMany({
        data: [
          {
            name: "Roadmap",
            type: "FILE",
            fileType: "markdown",
            parentId: productFolder.id,
            ownerId: userId,
            contentJson: DEFAULT_ROADMAP,
            sortOrder: 0
          },
          {
            name: "PRD — Q3 Launch",
            type: "FILE",
            fileType: "word",
            parentId: productFolder.id,
            ownerId: userId,
            contentJson: DEFAULT_PRD,
            sortOrder: 1
          },
          {
            name: "Metrics",
            type: "FILE",
            fileType: "excel",
            parentId: productFolder.id,
            ownerId: userId,
            contentJson: DEFAULT_METRICS,
            sortOrder: 2
          },
          {
            name: "Scratchpad Draft",
            type: "FILE",
            fileType: "text",
            parentId: productFolder.id,
            ownerId: userId,
            contentJson: DEFAULT_TEXT,
            sortOrder: 3
          }
        ]
      })

      // 4. 在 Design 下创建文件
      await db.document.createMany({
        data: [
          {
            name: "Design System Spec",
            type: "FILE",
            fileType: "word",
            parentId: designFolder.id,
            ownerId: userId,
            contentJson: JSON.stringify({ title: "Design System Spec", paragraphs: ["Our design system relies on 8pt spacing and OKLCH color palettes."] }),
            sortOrder: 0
          },
          {
            name: "User Research Docs",
            type: "FILE",
            fileType: "markdown",
            parentId: designFolder.id,
            ownerId: userId,
            contentJson: "# User Research\n\n- User interview notes go here...",
            sortOrder: 1
          }
        ]
      })

      // 重新查询新生成的数据
      documents = await db.document.findMany({
        where: { ownerId: userId },
        include: {
          owner: {
            select: {
              name: true,
              email: true
            }
          }
        },
        orderBy: [
          { sortOrder: 'asc' },
          { createdAt: 'asc' }
        ]
      })
    }

    const tree = buildTree(documents, null)
    return NextResponse.json(tree)
  } catch (error) {
    console.error("GET /api/files error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { name, type, fileType, parentId } = body

    if (!name || !type) {
      return NextResponse.json({ error: "Name and type are required" }, { status: 400 })
    }

    const normalizedParentId = parentId || null
    const lastSibling = await db.document.findFirst({
      where: {
        ownerId: userId,
        parentId: normalizedParentId,
      },
      orderBy: [
        { sortOrder: 'desc' },
        { createdAt: 'desc' }
      ],
      select: { sortOrder: true }
    })

    let defaultContent = ""
    if (type === "file" && fileType) {
      if (fileType === "word") {
        defaultContent = JSON.stringify({ title: name, paragraphs: ["Start writing..."] })
      } else if (fileType === "excel") {
        defaultContent = JSON.stringify({
          headers: ["Column A", "Column B", "Column C"],
          rows: [["", "", ""], ["", "", ""], ["", "", ""]]
        })
      } else if (fileType === "markdown") {
        defaultContent = `# ${name}\n\nStart typing markdown here...`
      } else {
        defaultContent = "Start typing here..."
      }
    }

    const newDoc = await db.document.create({
      data: {
        name,
        type: type === "folder" ? "FOLDER" : "FILE",
        fileType: type === "file" ? fileType : null,
        parentId: normalizedParentId,
        ownerId: userId,
        sortOrder: (lastSibling?.sortOrder ?? -1) + 1,
        contentJson: type === "file" ? defaultContent : null,
      }
    })

    return NextResponse.json({
      id: newDoc.id,
      name: newDoc.name,
      type: newDoc.type.toLowerCase(),
      fileType: newDoc.fileType ? newDoc.fileType.toLowerCase() : undefined,
      sortOrder: newDoc.sortOrder,
      expanded: newDoc.type === 'FOLDER' ? true : undefined
    })
  } catch (error) {
    console.error("POST /api/files error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
