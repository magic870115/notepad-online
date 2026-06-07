import { Viewer } from '@bytemd/react'
import gfm from '@bytemd/plugin-gfm'
import gemoji from '@bytemd/plugin-gemoji'
import mermaid from '@bytemd/plugin-mermaid'
import type { MarkdownContent } from '../../types'

interface ShareMarkdownViewProps {
  content: MarkdownContent
  widthMode?: 'standard' | 'wide' | 'full'
}

const plugins = [gfm(), gemoji(), mermaid()]

export default function ShareMarkdownView({ content, widthMode = 'wide' }: ShareMarkdownViewProps) {
  const widthClass = widthMode === 'standard' 
    ? 'max-w-[800px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1150px] xl:max-w-[1380px]' 
      : 'max-w-[95%]'

  return (
    <div className={`w-full mx-auto my-6 px-4 md:px-8 transition-all duration-300 ease-out ${widthClass}`}>
      <div className="bg-nd-surface paper-shadow rounded-xl overflow-hidden border border-nd-border">
        <div className="px-10 py-10">
          <Viewer value={content.source} plugins={plugins} />
        </div>
      </div>
    </div>
  )
}
