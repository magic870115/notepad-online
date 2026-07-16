"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { NotebookPen, CalendarDays } from 'lucide-react'

interface AppEntry {
  key: string
  href: string
  title: string
  description: string
  icon: typeof NotebookPen
  available: boolean
}

// 首页入口列表，后续新增功能只需在此追加一项
const APPS: AppEntry[] = [
  {
    key: 'notepad',
    href: '/notepad',
    title: '在线笔记',
    description: '协作式笔记与文档编辑',
    icon: NotebookPen,
    available: true,
  },
  {
    key: 'schedule',
    href: '/schedule',
    title: '日程管理',
    description: '待办 · 提醒 · 事件',
    icon: CalendarDays,
    available: true,
  },
]

// 同步 notepad 中保存的主题设置，保证首页观感一致
function applyStoredTheme() {
  if (typeof window === 'undefined') return
  try {
    const dark = localStorage.getItem('nodepad-theme') === 'dark'
    document.documentElement.classList.toggle('dark', dark)

    const theme = localStorage.getItem('nodepad-theme-color') || 'iris'
    const root = document.documentElement
    root.classList.remove('theme-emerald', 'theme-amber', 'theme-crimson', 'theme-midnight')
    if (theme !== 'iris') root.classList.add(`theme-${theme}`)
  } catch { /* localStorage 不可用 */ }
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    applyStoredTheme()
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <main className="min-h-full flex flex-col items-center justify-center bg-nd-bg px-6 py-16">
      <div className="w-full max-w-3xl">
        <header className="mb-12 text-center">
          <h1 className="text-3xl font-semibold text-nd-text-primary sm:text-4xl">
            工作台
          </h1>
          <p className="mt-3 text-sm text-nd-text-secondary sm:text-base">
            选择一个应用开始使用
          </p>
        </header>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {APPS.map((app) => {
            const Icon = app.icon
            const card = (
              <div className="group flex h-full flex-col items-center gap-3 rounded-2xl border border-nd-border bg-nd-surface p-6 text-center shadow-nd-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-nd-accent hover:shadow-nd-lg">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-nd-accent-muted text-nd-accent transition-colors group-hover:bg-nd-accent group-hover:text-white">
                  <Icon size={26} strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-nd-text-primary">{app.title}</h2>
                  <p className="mt-1 text-xs text-nd-text-tertiary">{app.description}</p>
                </div>
              </div>
            )

            return app.available ? (
              <Link key={app.key} href={app.href} className="block h-full">
                {card}
              </Link>
            ) : (
              <div key={app.key} className="block h-full cursor-not-allowed opacity-50">
                {card}
              </div>
            )
          })}
        </div>
      </div>
    </main>
  )
}
