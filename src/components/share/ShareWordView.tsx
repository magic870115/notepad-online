import type { WordContent } from '../../types'

interface ShareWordViewProps {
  content: WordContent
  widthMode?: 'standard' | 'wide' | 'full'
}

function paragraphsToHtml(paragraphs: string[]): string {
  return paragraphs.map((p) => `<p class="mb-4 leading-relaxed">${p}</p>`).join('')
}

export default function ShareWordView({ content, widthMode = 'wide' }: ShareWordViewProps) {
  const widthClass = widthMode === 'standard' 
    ? 'max-w-[800px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1150px] xl:max-w-[1380px]' 
      : 'max-w-[95%]'

  return (
    <div className={`w-full mx-auto my-6 px-4 md:px-8 transition-all duration-300 ease-out ${widthClass}`}>
      <div className="bg-nd-surface paper-shadow rounded-xl overflow-hidden border border-nd-border">
        <div className="px-10 pt-10 pb-6">
          <h1 className="text-h1 text-nd-text-primary mb-2">{content.title}</h1>
        </div>
        <div
          className="px-10 py-6 text-body text-nd-text-primary"
          dangerouslySetInnerHTML={{ __html: paragraphsToHtml(content.paragraphs) }}
        />
        <div className="px-10 py-3 border-t border-nd-border-light">
          <div className="flex items-center gap-4 text-caption text-nd-text-tertiary">
            <span>Words: 347</span>
            <span>Reading time: ~2 min</span>
          </div>
        </div>
      </div>
    </div>
  )
}
