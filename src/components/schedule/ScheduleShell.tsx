"use client"

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  CalendarDays,
  ListChecks,
  BellRing,
  Clock,
  LayoutTemplate,
} from 'lucide-react'
import type { Locale } from '@/i18n/LocaleContext'
import UserMenu from '@/components/ui/UserMenu'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { ScheduleProvider } from './ScheduleContext'
import CalendarView from './calendar/CalendarView'
import TodoView from './todo/TodoView'
import EventTimeline from './event/EventTimeline'
import ReminderView from './reminder/ReminderView'
import TemplateLibrary from './template/TemplateLibrary'

type Tab = 'calendar' | 'todo' | 'reminder' | 'event' | 'template'

interface ScheduleShellProps {
  dark: boolean
  locale: Locale
  onToggleDark: () => void
  onToggleLocale: () => void
  onLogout: () => void
}

const TABS: { key: Tab; label: string; icon: typeof CalendarDays }[] = [
  { key: 'calendar', label: '日历', icon: CalendarDays },
  { key: 'todo', label: '待办', icon: ListChecks },
  { key: 'reminder', label: '提醒', icon: BellRing },
  { key: 'event', label: '事件', icon: Clock },
  { key: 'template', label: '模板', icon: LayoutTemplate },
]

export default function ScheduleShell({ dark, locale, onToggleDark, onToggleLocale, onLogout }: ScheduleShellProps) {
  const [tab, setTab] = useState<Tab>('calendar')

  return (
    <ScheduleProvider>
      <div className="flex h-full flex-col bg-nd-bg">
        {/* 顶栏 */}
        <header className="flex items-center gap-2 border-b border-nd-border px-3 py-2.5 sm:gap-3 sm:px-4">
          <Link
            href="/"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-nd-text-secondary transition-colors hover:bg-nd-hover"
            aria-label="返回首页"
          >
            <ArrowLeft size={18} />
          </Link>
          <CalendarDays size={18} className="hidden shrink-0 text-nd-accent sm:block" />
          <h1 className="hidden shrink-0 text-sm font-semibold text-nd-text-primary md:block">日程管理</h1>

          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:ml-2 sm:flex-none">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
                  tab === key ? 'bg-nd-accent-muted text-nd-accent' : 'text-nd-text-secondary hover:bg-nd-hover'
                }`}
                title={label}
              >
                <Icon size={14} className="shrink-0" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>

          {/* 右上角:暗色切换(独立按钮) + 用户头像菜单 */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <ThemeToggle dark={dark} onToggle={onToggleDark} />
            <UserMenu
              locale={locale}
              onToggleLocale={onToggleLocale}
              onLogout={onLogout}
            />
          </div>
        </header>

        {/* 视图容器 */}
        <div className="min-h-0 flex-1 overflow-hidden">
          {tab === 'calendar' && <CalendarView />}
          {tab === 'todo' && <div className="h-full overflow-auto"><TodoView /></div>}
          {tab === 'reminder' && <div className="h-full overflow-auto"><ReminderView /></div>}
          {tab === 'event' && <div className="h-full overflow-auto"><EventTimeline /></div>}
          {tab === 'template' && <div className="h-full overflow-auto"><TemplateLibrary /></div>}
        </div>
      </div>
    </ScheduleProvider>
  )
}
