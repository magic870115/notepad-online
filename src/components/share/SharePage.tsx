import { useState } from 'react'
import { ArrowLeft, Eye, MessageSquare, Pencil } from 'lucide-react'
import type { DocumentContent, FileType } from '../../types'
import { useT } from '../../i18n/LocaleContext'
import ShareWordView from './ShareWordView'
import ShareExcelView from './ShareExcelView'
import ShareMarkdownView from './ShareMarkdownView'
import ShareTextView from './ShareTextView'

type Permission = 'view' | 'comment' | 'edit'

interface SharePageProps {
  fileName: string
  fileType: FileType
  content: DocumentContent
  permission: Permission
  onBack: () => void
}

function DocumentRenderer({ 
  fileType, content, widthMode 
}: { 
  fileType: FileType; content: DocumentContent; widthMode: 'standard' | 'wide' | 'full' 
}) {
  switch (fileType) {
    case 'word':
      if (content.type !== 'word') return null
      return <ShareWordView content={content.content} widthMode={widthMode} />
    case 'excel':
      if (content.type !== 'excel') return null
      return <ShareExcelView content={content.content} widthMode={widthMode} />
    case 'markdown':
      if (content.type !== 'markdown') return null
      return <ShareMarkdownView content={content.content} widthMode={widthMode} />
    case 'text':
      if (content.type !== 'text') return null
      return <ShareTextView content={content.content} widthMode={widthMode} />
    default:
      return null
  }
}

const permissionConfig: Record<Permission, { icon: typeof Eye; labelKey: string; color: string }> = {
  view: { icon: Eye, labelKey: 'share.canView', color: 'text-slate-500 bg-slate-50 border-slate-200' },
  comment: { icon: MessageSquare, labelKey: 'share.canComment', color: 'text-amber-500 bg-amber-50 border-amber-200' },
  edit: { icon: Pencil, labelKey: 'share.canEdit', color: 'text-emerald-500 bg-emerald-50 border-emerald-200' },
}

export default function SharePage({
  fileName,
  fileType,
  content,
  permission,
  onBack,
}: SharePageProps) {
  const { t } = useT()
  const [widthMode, setWidthMode] = useState<'standard' | 'wide' | 'full'>('wide')
  const permConfig = permissionConfig[permission]
  const PermIcon = permConfig.icon

  return (
    <div className="h-screen flex flex-col bg-nd-bg overflow-hidden">
      {/* Top banner */}
      <header className="shrink-0 bg-nd-surface border-b border-nd-border">
        <div className="flex items-center justify-between h-12 px-6 w-full">
          {/* Left: doc info */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBack}
              className="
                p-1.5 -ml-1 rounded-md shrink-0
                text-nd-text-secondary hover:text-nd-text-primary
                hover:bg-nd-hover
                transition-all duration-200 ease-out
                active:scale-95
              "
              aria-label="Back to editor"
              title="Back to editor"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[13px] font-medium text-nd-text-primary truncate">
                {fileName}
              </span>
              <span className="text-[12px] text-nd-text-tertiary shrink-0 hidden sm:inline">
                {t('share.sharedVia' as never)}
              </span>
            </div>
          </div>

          {/* Right: Layout Sizer and Permission Badge */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Width Sizer buttons (hidden on extra small screens) */}
            <div className="hidden sm:flex items-center bg-nd-hover/60 rounded-lg p-0.5 border border-nd-border">
              <button
                onClick={() => setWidthMode('standard')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'standard' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
                title={t('word.width.standard')}
              >
                {t('word.width.standard')}
              </button>
              <button
                onClick={() => setWidthMode('wide')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'wide' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
                title={t('word.width.wide')}
              >
                {t('word.width.wide')}
              </button>
              <button
                onClick={() => setWidthMode('full')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'full' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
                title={t('word.width.full')}
              >
                {t('word.width.full')}
              </button>
            </div>

            {/* Permission badge */}
            <div
              className={`
                shrink-0 flex items-center gap-1.5
                px-2.5 py-1 rounded-full
                text-[12px] font-medium
                border
                ${permConfig.color}
              `}
            >
              <PermIcon size={12} />
              {t(permConfig.labelKey as never)}
            </div>
          </div>
        </div>
      </header>

      {/* Document content */}
      <main className="flex-1 overflow-y-auto flex flex-col sm:p-6">
        <DocumentRenderer fileType={fileType} content={content} widthMode={widthMode} />
      </main>

      {/* Footer */}
      <footer className="shrink-0 h-10 flex items-center justify-center border-t border-nd-border bg-nd-surface">
        <p className="text-caption text-nd-text-tertiary">
          {t('share.poweredBy' as never)} · {t('share.viewOnly' as never)}
        </p>
      </footer>
    </div>
  )
}
