import { db } from "@/lib/db"
import { notFound } from "next/navigation"
import ShareClientPage from "@/components/share/ShareClientPage"

export default async function PublicSharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  if (!token) {
    notFound()
  }

  // Retrieve document using share token and check if isShared is true
  const document = await db.document.findFirst({
    where: { shareToken: token, isShared: true },
    include: {
      owner: {
        select: {
          name: true,
          email: true,
        }
      }
    }
  })

  if (!document) {
    notFound()
  }

  // Parse DB long text contentJson to DocumentContent format
  let content: any = null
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
  } catch (e) {
    console.error("Failed to parse document content JSON on load", e)
    content = {
      type: document.fileType?.toLowerCase(),
      content: rawContent
    }
  }

  const docInfo = {
    id: document.id,
    name: document.name,
    fileType: document.fileType ? (document.fileType.toLowerCase() as any) : "text",
    shareRole: document.shareRole,
    ownerName: document.owner?.name || "Anonymous",
    updatedAt: document.updatedAt.toISOString(),
  }

  return (
    <ShareClientPage
      token={token}
      doc={docInfo}
      initialContent={content}
    />
  )
}
