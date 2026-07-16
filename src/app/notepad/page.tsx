"use client"

import { useState, useCallback, useEffect } from 'react'
import { LocaleProvider, useT } from '../../i18n/LocaleContext'
import type { DocumentContent, FileType } from '../../types'
import AppShell from '../../components/layout/AppShell'
import SharePage from '../../components/share/SharePage'

type ViewMode = 'app' | 'shared'
type Permission = 'view' | 'comment' | 'edit'

interface ShareState {
  fileName: string
  fileType: FileType
  content: DocumentContent
  permission: Permission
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

function AppContent() {
  const { locale, setLocale } = useT()
  const [viewMode, setViewMode] = useState<ViewMode>('app')
  const [shareState, setShareState] = useState<ShareState | null>(null)
  const [dark, setDark] = useState(false)
  const [theme, setTheme] = useState<'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight'>('iris')
  const [mounted, setMounted] = useState(false)

  // 初始化设置以避免 SSR 水合不匹配 (Hydration Mismatch)
  useEffect(() => {
    setDark(getInitialDark())
    setTheme(getInitialTheme())
    setMounted(true)
  }, [])

  // 动态更新 <html> 的 dark 属性
  useEffect(() => {
    if (!mounted) return
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('nodepad-theme', dark ? 'dark' : 'light') } catch { /* */ }
  }, [dark, mounted])

  // 动态更新 <html> 的 OKLCH 主题属性
  useEffect(() => {
    if (!mounted) return
    const root = document.documentElement
    root.classList.remove('theme-emerald', 'theme-amber', 'theme-crimson', 'theme-midnight')
    if (theme !== 'iris') {
      root.classList.add(`theme-${theme}`)
    }
    try { localStorage.setItem('nodepad-theme-color', theme) } catch { /* */ }
  }, [theme, mounted])

  const handleChangeLocale = useCallback((l: any) => setLocale(l), [setLocale])
  const handleToggleDark = useCallback(() => setDark((prev) => !prev), [])
  const handleLogout = useCallback(() => {
    // Clerk 已经托管了登出，不需要额外的本地登出 API
  }, [])

  const handlePreviewShare = useCallback((doc: ShareState) => {
    setShareState(doc)
    setViewMode('shared')
  }, [])

  const handleBackFromShare = useCallback(() => {
    setViewMode('app')
    setShareState(null)
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <>
      <div className={viewMode === 'shared' ? 'hidden' : 'h-full'}>
        <AppShell
          locale={locale}
          dark={dark}
          theme={theme}
          onChangeLocale={handleChangeLocale}
          onToggleDark={handleToggleDark}
          onThemeChange={setTheme}
          onPreviewShare={handlePreviewShare}
          onLogout={handleLogout}
        />
      </div>
      {viewMode === 'shared' && shareState && (
        <SharePage
          fileName={shareState.fileName}
          fileType={shareState.fileType}
          content={shareState.content}
          permission={shareState.permission}
          onBack={handleBackFromShare}
        />
      )}
    </>
  )
}

export default function WorkspacePage() {
  return (
    <LocaleProvider>
      <AppContent />
    </LocaleProvider>
  )
}
