import { useState, useRef, useEffect } from 'react'
import { LogOut, ChevronRight } from 'lucide-react'
import { useUser } from '@clerk/nextjs'
import { useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/LocaleContext'

interface UserMenuProps {
  locale: Locale
  onToggleLocale: () => void
  onLogout: () => void
}

export default function UserMenu({ locale, onToggleLocale, onLogout }: UserMenuProps) {
  const { t } = useT()
  const { isSignedIn, user } = useUser()
  const [open, setOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    if (open) {
      document.addEventListener('mousedown', handleClick)
      document.addEventListener('keydown', handleKey)
    }
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const name = user?.fullName || user?.firstName || (isSignedIn ? 'User' : '未登录')
  const email = user?.primaryEmailAddress?.emailAddress || ''
  const initial = (user?.firstName?.[0] || user?.fullName?.[0] || email[0] || 'U').toUpperCase()

  return (
    <div className="relative" ref={menuRef}>
      {/* Avatar trigger */}
      <button
        onClick={() => setOpen(!open)}
        className={`h-7 w-7 rounded-full flex items-center justify-center overflow-hidden text-[11px] font-semibold text-white transition-all duration-200 ease-out hover:translate-y-[-1px] active:scale-95 ring-2 ${open ? 'ring-nd-accent' : 'ring-nd-border'}`}
        style={{ backgroundColor: '#6366f1' }}
        aria-label="User menu"
        title={name}
      >
        {isSignedIn && user?.imageUrl && !avatarError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.imageUrl} alt="Avatar" onError={() => setAvatarError(true)} className="h-full w-full object-cover" />
        ) : (
          <span>{initial}</span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-[220px] bg-nd-surface border border-nd-border rounded-xl shadow-nd-lg overflow-hidden animate-[scaleIn_150ms_ease-out] z-50">
          {/* Real user info */}
          <div className="px-4 py-3 border-b border-nd-border">
            <p className="text-[14px] font-medium text-nd-text-primary truncate">{name}</p>
            {email && <p className="text-[12px] text-nd-text-tertiary truncate">{email}</p>}
          </div>

          <div className="py-1">
            {/* Language */}
            <div className="px-4 py-2">
              <p className="text-[11px] font-medium text-nd-text-tertiary uppercase tracking-wider mb-1">Language</p>
              <button
                onClick={() => { onToggleLocale(); setOpen(false) }}
                className="w-full flex items-center justify-between px-3 py-2 text-[14px] text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover rounded-md transition-all duration-150"
              >
                <span>{locale === 'zh' ? '中文' : 'English'}</span>
                <ChevronRight size={13} className="text-nd-text-tertiary" />
              </button>
            </div>

            <div className="border-t border-nd-border mt-1 pt-1">
              <button
                onClick={() => { setOpen(false); onLogout() }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-[14px] text-red-500 hover:bg-red-500/5 transition-all duration-150"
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
