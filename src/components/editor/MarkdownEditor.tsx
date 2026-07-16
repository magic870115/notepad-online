import { useState, useEffect, useRef, useMemo } from 'react'
import { Editor, Viewer } from '@bytemd/react'
import { Eye, Pencil, Sparkles } from 'lucide-react'
import gfm from '@bytemd/plugin-gfm'
import gemoji from '@bytemd/plugin-gemoji'
import { customMermaidPlugin } from '../../lib/bytemd-mermaid'
import { customCopyPlugin } from '../../lib/bytemd-copy'
import { customTaskTogglePlugin, toggleTaskListItem } from '../../lib/bytemd-task-toggle'
import { useT } from '../../i18n/LocaleContext'
import type { MarkdownContent } from '../../types'

interface MarkdownEditorProps {
  content: MarkdownContent
  onSave?: (content: string) => void
  readOnly?: boolean
}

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

  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  // Ctrl+S / Cmd+S keydown listener
  useEffect(() => {
    if (readOnly) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 's' || e.code === 'KeyS')) {
        e.preventDefault()
        if (onSave) {
          onSave(valueRef.current)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [readOnly, onSave])
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit')
  const [isDesktopSplit, setIsDesktopSplit] = useState(true)
  const [isFullPreview, setIsFullPreview] = useState(false)
  const [widthMode, setWidthMode] = useState<'standard' | 'wide' | 'full'>('full')

  const plugins = useMemo(() => {
    return [
      gfm(),
      gemoji(),
      customMermaidPlugin(),
      customCopyPlugin(),
      customTaskTogglePlugin((index) => {
        setValue((prev) => toggleTaskListItem(prev, index))
      })
    ]
  }, [widthMode, isFullPreview, activeTab])

  const widthClass = widthMode === 'standard' 
    ? 'max-w-[800px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1150px] xl:max-w-[1380px]' 
      : 'max-w-[95%]'

  const { locale } = useT()

  useEffect(() => {
    const check = () => setIsDesktopSplit(window.innerWidth >= 1024)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-nd-bg">
      {/* 🛠️ Markdown Editor Toolbar */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between px-4 py-2 border-b border-nd-border bg-nd-surface/80 backdrop-blur-md shrink-0 select-none">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-nd-accent animate-pulse" />
            <span className="text-[12px] font-bold text-nd-text-secondary uppercase tracking-wider">
              {t('create.markdown')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Width Selector shown in All Modes */}
            <div className="flex items-center bg-nd-hover/60 rounded-lg p-0.5 border border-nd-border">
              <button
                onClick={() => setWidthMode('standard')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'standard' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
              >
                {t('word.width.standard')}
              </button>
              <button
                onClick={() => setWidthMode('wide')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'wide' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
              >
                {t('word.width.wide')}
              </button>
              <button
                onClick={() => setWidthMode('full')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'full' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
              >
                {t('word.width.full')}
              </button>
            </div>

            {/* Toggle Full Preview Mode */}
            <button
              onClick={() => setIsFullPreview(!isFullPreview)}
              className={`
                flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-all duration-200 cursor-pointer
                ${isFullPreview 
                  ? 'bg-nd-accent text-white border-nd-accent hover:bg-nd-accent-hover' 
                  : 'bg-nd-surface text-nd-text-secondary border-nd-border hover:bg-nd-hover hover:text-nd-text-primary'}
              `}
            >
              {isFullPreview ? <Pencil size={13} /> : <Eye size={13} />}
              <span>{isFullPreview ? (locale === 'zh' ? '编辑视图' : 'Editor View') : (locale === 'zh' ? '全预览模式' : 'Full Preview')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile tab switcher */}
      {!readOnly && !isFullPreview && !isDesktopSplit && (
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
      <div className={`markdown-editor-container flex-1 flex flex-col min-h-0 overflow-hidden ${isFullPreview ? '' : 'bg-nd-bg/40 p-0 sm:p-6'}`}>
        {readOnly ? (
          <div className="h-full overflow-y-auto px-6 py-4 bg-nd-surface rounded-xl border border-nd-border">
            <Viewer value={value} plugins={plugins} />
          </div>
        ) : isFullPreview ? (
          // Full Preview Mode (Paper layout similar to shared view)
          <div className="h-full overflow-y-auto bg-nd-bg">
            <div className={`w-full mx-auto my-6 px-4 md:px-8 transition-all duration-300 ease-out ${widthClass}`}>
              <div className="bg-nd-surface paper-shadow rounded-xl overflow-hidden border border-nd-border">
                <div className="px-10 py-10 min-h-[500px]">
                  <Viewer value={value} plugins={plugins} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={`
            mx-auto w-full flex-1 flex flex-col min-h-0
            bg-nd-surface paper-shadow rounded-none sm:rounded-xl border-0 sm:border border-nd-border
            transition-all duration-300 ease-out overflow-hidden
            ${widthClass}
          `}>
            {isDesktopSplit ? (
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
              <div className="h-full overflow-y-auto px-6 py-4">
                <Viewer value={value} plugins={plugins} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
