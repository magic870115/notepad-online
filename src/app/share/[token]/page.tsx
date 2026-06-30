import { db } from "@/lib/db"
import { notFound } from "next/navigation"
import ShareClientPage from "@/components/share/ShareClientPage"
import { cache } from "react"
import type { Metadata } from "next"

// Cache document loading to prevent duplicate DB queries during metadata generation and page rendering
const getSharedDocument = cache(async (token: string) => {
  return await db.document.findFirst({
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
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const { token } = await params
  if (!token) return {}

  const document = await getSharedDocument(token)
  if (!document) {
    return {
      title: "Document Not Found - Nodepad",
    }
  }

  const fileTypeLabel = document.fileType ? document.fileType.toUpperCase() : "Document"
  const titleText = `${document.name} - Nodepad ${fileTypeLabel}`
  const descriptionText = `View the shared ${fileTypeLabel.toLowerCase()} "${document.name}" by ${document.owner?.name || "Anonymous"} on Nodepad, the collaborative notebook platform.`

  return {
    title: titleText,
    description: descriptionText,
    openGraph: {
      title: titleText,
      description: descriptionText,
      type: "article",
      siteName: "Nodepad",
    },
    twitter: {
      card: "summary_large_image",
      title: titleText,
      description: descriptionText,
    }
  }
}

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
  const document = await getSharedDocument(token)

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
