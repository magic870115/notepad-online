import { useState, useEffect } from 'react'
import { Editor, Viewer } from '@bytemd/react'
import gfm from '@bytemd/plugin-gfm'
import gemoji from '@bytemd/plugin-gemoji'
import mermaid from '@bytemd/plugin-mermaid'
import { useT } from '../../i18n/LocaleContext'
import type { MarkdownContent } from '../../types'

interface MarkdownEditorProps {
  content: MarkdownContent
  onSave?: (content: string) => void
  readOnly?: boolean
}

const plugins = [gfm(), gemoji(), mermaid()]

export default function MarkdownEditor({ content, onSave, readOnly }: MarkdownEditorProps) {
  const { t } = useT()
  const [value, setValue] = useState(content.source)

  // Sync state when active document changes
  useEffect(() => {
    setValue(content.source)
  }, [content])

  // Debounced auto-save hook
  useEffect(() => {
    if (readOnly || !onSave) return
    if (value === content.source) return

    const timer = setTimeout(() => {
      onSave(value)
    }, 2000)

    return () => clearTimeout(timer)
  }, [value, content, onSave])

  // Ctrl+S / Cmd+S keydown listener
  useEffect(() => {
    if (readOnly) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (onSave) {
          onSave(value)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [value, onSave])
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit')
  const [isDesktopSplit, setIsDesktopSplit] = useState(true)

  useEffect(() => {
    const check = () => setIsDesktopSplit(window.innerWidth >= 1024)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return (
    <div className="flex-1 flex flex-col editor-workspace-mesh min-h-0 overflow-hidden">
      {/* Mobile tab switcher */}
      {!readOnly && !isDesktopSplit && (
        <div className="shrink-0 px-4 pt-3 pb-2">
          <div className="flex bg-nd-hover rounded-lg p-0.5 relative max-w-xs mx-auto">
            <div className={`
              absolute top-0.5 bottom-0.5 w-[calc(50%-2px)]
              bg-nd-surface rounded-md shadow-nd-sm
              segmented-slider
              ${activeTab === 'preview' ? 'translate-x-full' : 'translate-x-0'}
            `} />
            {(['edit', 'preview'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`
                  relative z-10 flex-1 py-2 text-[14px] font-medium rounded-md transition-colors duration-200
                  ${activeTab === tab ? 'text-nd-text-primary' : 'text-nd-text-secondary hover:text-nd-text-primary'}
                `}
              >
                {tab === 'edit' ? t('md.edit') : t('md.preview')}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ByteMD Editor Wrapper with explicit height constraint to enable scrollbars */}
      <div className="markdown-editor-container flex-1 flex flex-col min-h-0 overflow-hidden">
        {readOnly ? (
          <div className="h-full overflow-y-auto px-6 py-4 bg-nd-surface">
            <Viewer value={value} plugins={plugins} />
          </div>
        ) : isDesktopSplit ? (
          <Editor
            value={value}
            plugins={plugins}
            onChange={(v) => setValue(v)}
          />
        ) : activeTab === 'edit' ? (
          <Editor
            value={value}
            plugins={plugins}
            onChange={(v) => setValue(v)}
          />
        ) : (
          <div className="h-full overflow-y-auto px-6 py-4 bg-nd-surface">
            <Viewer value={value} plugins={plugins} />
          </div>
        )}
      </div>
    </div>
  )
}
