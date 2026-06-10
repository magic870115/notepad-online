"use client"

import { useState, useCallback, useEffect } from 'react'
import { Eye, MessageSquare, Pencil, Sparkles, Globe } from 'lucide-react'
import type { DocumentContent, FileType } from '../../types'
import { useT, LocaleProvider } from '../../i18n/LocaleContext'
import dynamic from 'next/dynamic'
import AvatarGroup from '../ui/AvatarGroup'

const DynamicEditor = dynamic(() => import('../editor/DynamicEditor'), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center text-nd-text-tertiary">
      <div className="flex flex-col items-center gap-3">
        <div className="w-5 h-5 rounded-full border-2 border-nd-accent border-t-transparent animate-spin" />
        <p className="text-xs">Loading editor...</p>
      </div>
    </div>
  )
})
import SyncBadge from '../ui/SyncBadge'
import ThemeToggle from '../ui/ThemeToggle'
import ToastContainer, { showToast } from '../ui/Toast'
import ShareWordView from './ShareWordView'
import ShareExcelView from './ShareExcelView'
import ShareMarkdownView from './ShareMarkdownView'
import ShareTextView from './ShareTextView'

type Permission = 'view' | 'comment' | 'edit'

interface ShareClientPageProps {
  token: string
  doc: {
    id: string
    name: string
    fileType: FileType
    shareRole: string
    ownerName: string
  }
  initialContent: DocumentContent
}

const permissionConfig: Record<Permission, { icon: typeof Eye; labelKey: string; color: string }> = {
  view: { icon: Eye, labelKey: 'share.canView', color: 'text-slate-500 bg-slate-50 border-slate-200 dark:bg-slate-950 dark:border-slate-800' },
  comment: { icon: MessageSquare, labelKey: 'share.canComment', color: 'text-amber-500 bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800' },
  edit: { icon: Pencil, labelKey: 'share.canEdit', color: 'text-emerald-500 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800' },
}

function getInitialDark(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const stored = localStorage.getItem('nodepad-theme')
    if (stored === 'dark') return true
    if (stored === 'light') return false
  } catch { /* */ }
  return false
}

function getInitialTheme(): 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight' {
  if (typeof window === 'undefined') return 'iris'
  try {
    return (localStorage.getItem('nodepad-theme-color') as any) || 'iris'
  } catch {
    return 'iris'
  }
}

function ShareClientContent({ token, doc, initialContent }: ShareClientPageProps) {
  const { t } = useT()
  const [content, setContent] = useState<DocumentContent>(initialContent)
  const [saveStatus, setSaveStatus] = useState<'synced' | 'saving' | 'saved'>('synced')
  const [activeCollaborators, setActiveCollaborators] = useState<any[]>([])
  
  const [dark, setDark] = useState(false)
  const [theme, setTheme] = useState<'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight'>('iris')
  const [widthMode, setWidthMode] = useState<'standard' | 'wide' | 'full'>('wide')
  const [mounted, setMounted] = useState(false)

  // Initialize theme settings to prevent Hydration Mismatches
  useEffect(() => {
    setDark(getInitialDark())
    setTheme(getInitialTheme())
    setMounted(true)
  }, [])

  // Sync dark class on html tag
  useEffect(() => {
    if (!mounted) return
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('nodepad-theme', dark ? 'dark' : 'light') } catch { /* */ }
  }, [dark, mounted])

  // Sync theme-color class on html tag
  useEffect(() => {
    if (!mounted) return
    const root = document.documentElement
    root.classList.remove('theme-emerald', 'theme-amber', 'theme-crimson', 'theme-midnight')
    if (theme !== 'iris') {
      root.classList.add(`theme-${theme}`)
    }
    try { localStorage.setItem('nodepad-theme-color', theme) } catch { /* */ }
  }, [theme, mounted])

  const handleToggleDark = useCallback(() => setDark((prev) => !prev), [])
  const handleThemeChange = useCallback((newTheme: 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight') => setTheme(newTheme), [])

  // Handle save requests for guests with edit rights
  const handleSave = useCallback(async (newContent: any) => {
    if (doc.shareRole !== 'EDITOR') return
    setSaveStatus('saving')
    try {
      const contentJson = typeof newContent === 'string' ? newContent : JSON.stringify(newContent)
      const res = await fetch(`/api/share/${token}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentJson })
      })
      if (res.ok) {
        setSaveStatus('saved')
        setTimeout(() => setSaveStatus('synced'), 1500)
        
        // Sync local component state
        setContent(prev => {
          const updatedContent = { ...prev }
          if (updatedContent.type === 'text') {
            updatedContent.content = newContent
          } else if (updatedContent.type === 'markdown') {
            updatedContent.content = { source: newContent }
          } else if (updatedContent.type === 'word' || updatedContent.type === 'excel') {
            updatedContent.content = newContent
          }
          return updatedContent
        })
      } else {
        setSaveStatus('synced')
        showToast("Failed to save changes", "error")
      }
    } catch (err) {
      console.error("Save error:", err)
      setSaveStatus('synced')
      showToast("Failed to save changes", "error")
    }
  }, [token, doc.shareRole])

  if (!mounted) return null

  const permission: Permission = doc.shareRole === 'EDITOR' ? 'edit' : 'view'
  const permConfig = permissionConfig[permission]
  const PermIcon = permConfig.icon

  return (
    <div className="h-screen flex flex-col bg-nd-bg overflow-hidden">
      {/* Top Bar for shared pages */}
      <header className="shrink-0 bg-nd-surface border-b border-nd-border h-12 flex items-center justify-between px-6 select-none">
        
        {/* Left: Document info */}
        <div className="flex items-center gap-3 min-w-0">
          <Globe size={16} className="text-nd-accent animate-pulse shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-bold text-nd-text-primary truncate">
              {doc.name}
            </span>
            <span className="text-caption text-nd-text-tertiary hidden sm:inline">
              · {t('share.sharedVia' as never)} {doc.ownerName}
            </span>
          </div>
        </div>

        {/* Right: Theme options, Sync badge & Permission Tag */}
        <div className="flex items-center gap-3 shrink-0">
          
          {doc.shareRole === 'EDITOR' && (
            <SyncBadge status={saveStatus} />
          )}

          {activeCollaborators.length > 0 && (
            <>
              <AvatarGroup collaborators={activeCollaborators} />
              <div className="w-px h-5 bg-nd-border-light" />
            </>
          )}

          <div className="flex items-center bg-nd-hover/30 border border-nd-border rounded-lg p-0.5">
            {(['iris', 'emerald', 'amber', 'crimson', 'midnight'] as const).map((tName) => (
              <button
                key={tName}
                onClick={() => handleThemeChange(tName)}
                className={`w-3.5 h-3.5 rounded-full m-1 border border-nd-border transition-all duration-150 active:scale-90 ${theme === tName ? 'ring-2 ring-nd-accent' : 'opacity-80'}`}
                style={{
                  backgroundColor: 
                    tName === 'iris' ? '#6366f1' :
                    tName === 'emerald' ? '#10b981' :
                    tName === 'amber' ? '#f59e0b' :
                    tName === 'crimson' ? '#e11d48' : '#0f172a'
                }}
                title={`Theme: ${tName}`}
              />
            ))}
          </div>

          {/* Width Sizer buttons for read-only viewing */}
          {doc.shareRole !== 'EDITOR' && (
            <div className="hidden sm:flex items-center bg-nd-hover/30 border border-nd-border rounded-lg p-0.5">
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
          )}

          <ThemeToggle dark={dark} onToggle={handleToggleDark} />

          {/* Permission badge */}
          <div
            className={`
              shrink-0 flex items-center gap-1.5
              px-2.5 py-1 rounded-full
              text-[11px] font-bold uppercase tracking-wider
              border
              ${permConfig.color}
            `}
          >
            <PermIcon size={12} />
            <span>{t(permConfig.labelKey as never)}</span>
          </div>
        </div>
      </header>

      {/* Main content viewport */}
      <main className={`flex-1 flex flex-col min-h-0 relative ${doc.shareRole !== 'EDITOR' ? 'overflow-y-auto sm:p-6' : 'overflow-hidden'}`}>
        {doc.shareRole !== 'EDITOR' ? (
          <>
            {doc.fileType === 'word' && content.type === 'word' && (
              <ShareWordView content={content.content} widthMode={widthMode} />
            )}
            {doc.fileType === 'excel' && content.type === 'excel' && (
              <ShareExcelView content={content.content} widthMode={widthMode} />
            )}
            {doc.fileType === 'markdown' && content.type === 'markdown' && (
              <ShareMarkdownView content={content.content} widthMode={widthMode} />
            )}
            {doc.fileType === 'text' && content.type === 'text' && (
              <ShareTextView content={content.content} widthMode={widthMode} />
            )}
          </>
        ) : (
          <DynamicEditor
            fileType={doc.fileType}
            content={content}
            onSave={handleSave}
            documentId={doc.id}
            isCollaborative={true}
            readOnly={false}
            onCollaboratorsChange={setActiveCollaborators}
            documentName={doc.name}
            ownerName={doc.ownerName}
            updatedAt={(doc as any).updatedAt}
          />
        )}
      </main>

      {/* Footer banner */}
      <footer className="shrink-0 h-8 flex items-center justify-center border-t border-nd-border bg-nd-surface select-none">
        <p className="text-[11px] text-nd-text-tertiary flex items-center gap-1.5">
          <Sparkles size={11} className="text-nd-accent" />
          <span>Powered by Nodepad Online · Safe, secure and instant collaboration</span>
        </p>
      </footer>

      <ToastContainer />
    </div>
  )
}

export default function ShareClientPage(props: ShareClientPageProps) {
  return (
    <LocaleProvider>
      <ShareClientContent {...props} />
    </LocaleProvider>
  )
}
