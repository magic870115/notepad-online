import { useMemo } from 'react'
import { Viewer } from '@bytemd/react'
import gfm from '@bytemd/plugin-gfm'
import gemoji from '@bytemd/plugin-gemoji'
import { customMermaidPlugin } from '../../lib/bytemd-mermaid'
import { customCopyPlugin } from '../../lib/bytemd-copy'
import { customTaskTogglePlugin } from '../../lib/bytemd-task-toggle'
import type { MarkdownContent } from '../../types'

interface ShareMarkdownViewProps {
  content: MarkdownContent
  widthMode?: 'standard' | 'wide' | 'full'
}

export default function ShareMarkdownView({ content, widthMode = 'wide' }: ShareMarkdownViewProps) {
  const plugins = useMemo(() => {
    return [
      gfm(),
      gemoji(),
      customMermaidPlugin(),
      customCopyPlugin(),
      customTaskTogglePlugin()
    ]
  }, [widthMode])

  const widthClass = widthMode === 'standard' 
    ? 'max-w-[800px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1150px] xl:max-w-[1380px]' 
      : 'max-w-[95%]'

  return (
    <div className={`w-full mx-auto my-0 px-0 sm:px-4 md:px-8 transition-all duration-300 ease-out flex-1 flex flex-col ${widthClass}`}>
      <div className="bg-nd-surface paper-shadow rounded-none sm:rounded-xl overflow-hidden border-0 sm:border border-nd-border flex-1 flex flex-col">
        <div className="flex-1 px-4 py-6 sm:px-10 sm:py-10">
          <Viewer value={content.source} plugins={plugins} />
        </div>
      </div>
    </div>
  )
}
