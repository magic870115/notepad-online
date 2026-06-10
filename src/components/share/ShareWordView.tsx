import type { WordContent } from '../../types'

interface ShareWordViewProps {
  content: any // Support both WordContent mock and Tiptap JSON formats
  widthMode?: 'standard' | 'wide' | 'full'
}

function paragraphsToHtml(paragraphs: string[] = []): string {
  return paragraphs.map((p) => `<p class="mb-4 leading-relaxed">${p}</p>`).join('')
}

function tiptapToHtml(node: any): string {
  if (!node) return ''
  if (node.type === 'text') {
    let text = node.text || ''
    if (node.marks) {
      for (const mark of node.marks) {
        if (mark.type === 'bold') text = `<strong>${text}</strong>`
        if (mark.type === 'italic') text = `<em>${text}</em>`
        if (mark.type === 'underline') text = `<u>${text}</u>`
      }
    }
    return text
  }
  
  const childrenHtml = (node.content || []).map(tiptapToHtml).join('')
  
  switch (node.type) {
    case 'heading':
      const level = node.attrs?.level || 1
      const sizeClass = level === 1 ? 'text-[24px]' : level === 2 ? 'text-[20px]' : 'text-[16px]'
      return `<h${level} class="${sizeClass} text-nd-text-primary font-bold mb-4 mt-6 first:mt-0">${childrenHtml}</h${level}>`
    case 'paragraph':
      return `<p class="mb-4 leading-relaxed min-h-[1.5em]">${childrenHtml || '&nbsp;'}</p>`
    case 'bulletList':
      return `<ul class="list-disc pl-6 mb-4">${childrenHtml}</ul>`
    case 'orderedList':
      return `<ol class="list-decimal pl-6 mb-4">${childrenHtml}</ol>`
    case 'listItem':
      return `<li class="mb-1">${childrenHtml}</li>`
    case 'blockquote':
      return `<blockquote class="border-l-4 border-nd-border pl-4 italic my-4 text-nd-text-secondary">${childrenHtml}</blockquote>`
    case 'code':
      return `<code class="bg-nd-hover px-1.5 py-0.5 rounded font-mono text-[13px]">${childrenHtml}</code>`
    case 'doc':
      return childrenHtml
    default:
      return childrenHtml
  }
}

export default function ShareWordView({ content, widthMode = 'wide' }: ShareWordViewProps) {
  const widthClass = widthMode === 'standard' 
    ? 'max-w-[800px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1150px] xl:max-w-[1380px]' 
      : 'max-w-[95%]'

  const isTiptap = content && content.type === 'doc'
  const htmlContent = isTiptap 
    ? tiptapToHtml(content) 
    : paragraphsToHtml(content?.paragraphs || [])

  return (
    <div className={`w-full mx-auto my-0 px-0 sm:px-4 md:px-8 transition-all duration-300 ease-out flex-1 flex flex-col ${widthClass}`}>
      <div className="bg-nd-surface paper-shadow rounded-none sm:rounded-xl overflow-hidden border-0 sm:border border-nd-border flex-1 flex flex-col justify-between">
        <div className="flex-1">
          {!isTiptap && content?.title && (
            <div className="px-4 pt-6 pb-2 sm:px-10 sm:pt-10 sm:pb-2">
              <h1 className="text-h1 text-nd-text-primary mb-2">{content.title}</h1>
            </div>
          )}
          <div
            className="px-4 py-6 sm:px-10 sm:py-8 text-body text-nd-text-primary prose max-w-none"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        </div>
        <div className="px-4 py-3 sm:px-10 sm:py-3 border-t border-nd-border-light">
          <div className="flex items-center gap-4 text-caption text-nd-text-tertiary">
            <span>Words: 347</span>
            <span>Reading time: ~2 min</span>
          </div>
        </div>
      </div>
    </div>
  )
}
