import { useState, useEffect, useRef } from 'react'
import { FileText, AlignLeft, Sparkles, Download } from 'lucide-react'
import { showToast } from '../ui/Toast'
import { useT } from '../../i18n/LocaleContext'

interface TextEditorProps {
  content: string
  onSave?: (content: string) => void
  readOnly?: boolean
}

export default function TextEditor({ content, onSave, readOnly }: TextEditorProps) {
  const { t } = useT()
  const [value, setValue] = useState(() => content)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Synchronize when active file changes
  useEffect(() => {
    setValue(content)
  }, [content])

  // Debounced auto-save on value change
  useEffect(() => {
    if (readOnly || !onSave) return
    if (value === content) return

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

  // Calculate statistics
  const lines = value.split('\n')
  const charCount = value.length
  const wordCount = value.trim() === '' ? 0 : value.trim().split(/\s+/).length
  const lineCount = lines.length

  // Synchronize scrolling of line numbers column with the textarea
  const lineNumbersRef = useRef<HTMLDivElement>(null)
  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  // Export as .txt file
  const handleExportTxt = () => {
    const blob = new Blob([value], { type: 'text/plain;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', 'plain_text_document.txt')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast(t('text.toast.exported'), 'success')
  }

  return (
    <div className="flex-1 flex flex-col bg-nd-bg min-h-0 select-none">
      
      {/* 🛠️ Elegant Plain Text Toolbar */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2 border-b border-nd-border bg-nd-surface/80 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-2">
          <FileText size={15} className="text-rose-500" />
          <span className="text-[12px] font-bold text-nd-text-secondary uppercase tracking-wider">
            {t('text.header.type')}
          </span>
        </div>
        
        <div className="w-px h-4 bg-nd-border shrink-0" />

        {/* Stats Summary badges */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-nd-text-tertiary">
          <AlignLeft size={13} />
          <span>{lineCount} {t('text.lines')}</span>
          <span>·</span>
          <span>{wordCount} {t('text.words')}</span>
          <span>·</span>
          <span>{charCount} {t('text.chars')}</span>
        </div>

        {/* Export Txt button */}
        <button
          onClick={handleExportTxt}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-white bg-nd-accent hover:bg-nd-accent-hover rounded-lg shadow-sm hover:translate-y-[-0.5px] transition-all duration-200 ml-auto"
        >
          <Download size={13} />
          <span>{t('text.export')}</span>
        </button>
      </div>

      {/* 📝 Double Column Layout for Monospace Text Area */}
      <div className="flex-1 flex min-h-0 bg-nd-surface/30 relative">
        
        {/* 🔢 Custom Monospace Line Numbers */}
        <div
          ref={lineNumbersRef}
          className="
            w-12 py-4 border-r border-nd-border bg-nd-surface/40
            text-right pr-3 font-mono text-[13px] text-nd-text-tertiary/60
            select-none overflow-hidden shrink-0 leading-[22px]
          "
        >
          {lines.map((_, idx) => (
            <div key={idx} className="h-[22px]">
              {idx + 1}
            </div>
          ))}
        </div>

        {/* ✍️ Plain Monospace Textarea Area */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onScroll={handleScroll}
          spellCheck={false}
          readOnly={readOnly}
          placeholder={readOnly ? t('text.placeholder.readonly') : t('text.placeholder.edit')}
          className="
            flex-1 h-full py-4 px-5 bg-transparent border-none outline-none resize-none
            font-mono text-[13.5px] leading-[22px] text-nd-text-primary
            placeholder:text-nd-text-tertiary/40
            focus:ring-0 selection:bg-nd-accent/10
            overflow-y-auto
          "
        />
      </div>

      {/* 💡 Custom AI Writing Assistant Promo Bottom Bar */}
      <div className="h-8 flex items-center gap-2 px-4 border-t border-nd-border bg-nd-surface/60 shrink-0">
        <Sparkles size={13} className="text-nd-accent animate-pulse" />
        <span className="text-caption text-nd-text-tertiary">
          {readOnly ? t('text.status.readonly') : t('text.status.edit')}
        </span>
      </div>
    </div>
  )
}
