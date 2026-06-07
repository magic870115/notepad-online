import { useState, useRef, useEffect } from 'react'
import { User, Settings, LogOut, ChevronRight } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/LocaleContext'
import ThemeToggle from './ThemeToggle'

interface UserMenuProps {
  dark: boolean
  locale: Locale
  onToggleDark: () => void
  onToggleLocale: () => void
  onLogout: () => void
}

export default function UserMenu({
  dark,
  locale,
  onToggleDark,
  onToggleLocale,
  onLogout,
}: UserMenuProps) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    if (open) {
      document.addEventListener('mousedown', handleClick)
      document.addEventListener('keydown', handleKey)
    }
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div className="relative" ref={menuRef}>
      {/* Avatar trigger */}
      <button
        onClick={() => setOpen(!open)}
        className={`
          h-7 w-7 rounded-full flex items-center justify-center
          text-[11px] font-semibold text-white
          transition-all duration-200 ease-out
          hover:translate-y-[-1px]
          active:scale-95
          ring-2 ring-nd-border
          ${open ? 'ring-nd-accent' : ''}
        `}
        style={{ backgroundColor: '#6366f1' }}
        aria-label="User menu"
      >
        SC
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="
            absolute right-0 top-full mt-2
            w-[220px]
            bg-nd-surface
            border border-nd-border
            rounded-xl shadow-nd-lg
            overflow-hidden
            animate-[scaleIn_150ms_ease-out]
            z-50
          "
        >
          {/* User info */}
          <div className="px-4 py-3 border-b border-nd-border">
            <p className="text-[14px] font-medium text-nd-text-primary">
              Sarah Chen
            </p>
            <p className="text-[12px] text-nd-text-tertiary">
              sarah@acme.inc
            </p>
          </div>

          {/* Menu items */}
          <div className="py-1">
            <button className="
              w-full flex items-center gap-2.5 px-4 py-2 text-[14px]
              text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover
              transition-all duration-150
            ">
              <User size={14} />
              <span>{t('user.profile')}</span>
            </button>

            <button className="
              w-full flex items-center gap-2.5 px-4 py-2 text-[14px]
              text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover
              transition-all duration-150
            ">
              <Settings size={14} />
              <span>{t('user.settings')}</span>
            </button>

            {/* Theme */}
            <div className="px-4 py-2">
              <p className="text-[11px] font-medium text-nd-text-tertiary uppercase tracking-wider mb-1">
                {t('user.theme')}
              </p>
              <ThemeToggle dark={dark} onToggle={onToggleDark} variant="menu" />
            </div>

            {/* Language */}
            <div className="px-4 py-2">
              <p className="text-[11px] font-medium text-nd-text-tertiary uppercase tracking-wider mb-1">
                Language
              </p>
              <button
                onClick={() => { onToggleLocale(); setOpen(false) }}
                className="
                  w-full flex items-center justify-between px-3 py-2 text-[14px]
                  text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover
                  rounded-md transition-all duration-150
                "
              >
                <span>{locale === 'zh' ? '中文' : 'English'}</span>
                <ChevronRight size={13} className="text-nd-text-tertiary" />
              </button>
            </div>

            <div className="border-t border-nd-border mt-1 pt-1">
              <button
                onClick={() => { setOpen(false); onLogout() }}
                className="
                  w-full flex items-center gap-2.5 px-4 py-2 text-[14px]
                  text-red-500 hover:bg-red-50
                  transition-all duration-150
                "
              >
                <LogOut size={14} />
                <span>{t('user.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
