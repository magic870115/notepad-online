"use client"

import { useState, useEffect, useCallback } from 'react'
import { useClerk } from '@clerk/nextjs'
import { LocaleProvider, useT } from '@/i18n/LocaleContext'
import ScheduleShell from '@/components/schedule/ScheduleShell'

function getInitialDark(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const stored = localStorage.getItem('nodepad-theme')
    if (stored === 'dark') return true
    if (stored === 'light') return false
  } catch { /* */ }
  return false
}

type ThemeColor = 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight'

function getInitialTheme(): ThemeColor {
  if (typeof window === 'undefined') return 'iris'
  try {
    return (localStorage.getItem('nodepad-theme-color') as ThemeColor) || 'iris'
  } catch {
    return 'iris'
  }
}

function ScheduleApp() {
  const { locale, setLocale } = useT()
  const { signOut } = useClerk()
  const [dark, setDark] = useState(false)
  const [theme] = useState<ThemeColor>(getInitialTheme)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setDark(getInitialDark())
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('nodepad-theme', dark ? 'dark' : 'light') } catch { /* */ }
  }, [dark, mounted])

  useEffect(() => {
    if (!mounted) return
    const root = document.documentElement
    root.classList.remove('theme-emerald', 'theme-amber', 'theme-crimson', 'theme-midnight')
    if (theme !== 'iris') root.classList.add(`theme-${theme}`)
  }, [theme, mounted])

  const onToggleDark = useCallback(() => setDark((p) => !p), [])
  const onToggleLocale = useCallback(() => setLocale(locale === 'zh' ? 'en' : 'zh'), [locale, setLocale])
  const onLogout = useCallback(() => { signOut({ redirectUrl: '/' }) }, [signOut])

  if (!mounted) return null

  return (
    <div className="h-dvh">
      <ScheduleShell dark={dark} locale={locale} onToggleDark={onToggleDark} onToggleLocale={onToggleLocale} onLogout={onLogout} />
    </div>
  )
}

export default function SchedulePage() {
  return (
    <LocaleProvider>
      <ScheduleApp />
    </LocaleProvider>
  )
}
