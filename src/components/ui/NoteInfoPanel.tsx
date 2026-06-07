import { X, FileText, Calendar, User, Type } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'
import type { FileNode } from '../../types'

interface NoteInfoPanelProps {
  open: boolean
  node: FileNode | null
  onClose: () => void
  wordCount?: number
}

export default function NoteInfoPanel({ open, node, onClose, wordCount }: NoteInfoPanelProps) {
  const { locale, t } = useT()

  const formatTime = (isoString?: string) => {
    if (!isoString) return '—'
    try {
      const date = new Date(isoString)
      return date.toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })
    } catch {
      return '—'
    }
  }

  if (!open || !node) return null

  const fileTypeLabel = () => {
    switch (node.fileType) {
      case 'markdown': return t('create.markdown')
      case 'word': return t('create.word')
      case 'excel': return t('create.excel')
      default: return '—'
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/4 transition-opacity duration-300 ease-out"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="
          relative z-10 w-[300px]
          bg-nd-surface
          border-l border-nd-border
          shadow-nd-xl
          h-full
          animate-[slideInRight_250ms_ease-out]
          flex flex-col
        "
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-nd-border shrink-0">
          <h2 className="text-[16px] font-semibold text-nd-text-primary">
            {t('info.title')}
          </h2>
          <button
            onClick={onClose}
            className="
              p-1.5 rounded-md
              text-nd-text-secondary hover:text-nd-text-primary
              hover:bg-nd-hover
              transition-all duration-200 ease-out
              active:scale-95
            "
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 px-5 py-4 flex flex-col gap-5">
          {/* File icon + name */}
          <div className="flex items-center gap-3 pb-4 border-b border-nd-border-light">
            <div className="p-2.5 rounded-lg bg-nd-hover">
              <FileText size={22} className="text-nd-accent-muted" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-medium text-nd-text-primary truncate">
                {node.name}
              </p>
              <p className="text-[12px] text-nd-text-tertiary">
                {fileTypeLabel()}
              </p>
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col gap-3">
            <InfoRow icon={Type} label={t('info.type')} value={fileTypeLabel()} />
            <InfoRow icon={User} label={t('info.author')} value={node.ownerName || '—'} />
            <InfoRow icon={Calendar} label={t('info.created')} value={formatTime(node.createdAt)} />
            <InfoRow icon={Calendar} label={t('info.modified')} value={formatTime(node.updatedAt)} />
          </div>

          {/* Stats */}
          <div className="bg-nd-bg rounded-lg p-4 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-nd-text-secondary">{t('info.wordCount')}</span>
              <span className="text-[15px] font-semibold text-nd-text-primary">
                {wordCount !== undefined ? wordCount : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof FileText; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon size={14} className="text-nd-text-tertiary shrink-0" />
      <span className="text-[13px] text-nd-text-secondary min-w-[60px]">{label}</span>
      <span className="text-[13px] text-nd-text-primary font-medium truncate">{value}</span>
    </div>
  )
}
