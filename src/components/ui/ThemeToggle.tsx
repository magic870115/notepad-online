import { Sun, Moon } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'

interface ThemeToggleProps {
  dark: boolean
  onToggle: () => void
  variant?: 'icon' | 'menu'
}

export function useTheme() {
  // Simple: just toggle .dark on <html>
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  function setDark(enabled: boolean) {
    document.documentElement.classList.toggle('dark', enabled)
    try { localStorage.setItem('nodepad-theme', enabled ? 'dark' : 'light') } catch { /* */ }
  }

  function toggle() {
    const next = !document.documentElement.classList.contains('dark')
    setDark(next)
  }

  // Initialize from localStorage
  function init() {
    try {
      const stored = localStorage.getItem('nodepad-theme')
      if (stored === 'dark') setDark(true)
      else if (stored === 'light') setDark(false)
    } catch { /* */ }
  }

  return { isDark, setDark, toggle, init }
}

export default function ThemeToggle({ dark, onToggle, variant = 'icon' }: ThemeToggleProps) {
  const { t } = useT()

  if (variant === 'menu') {
    return (
      <button
        onClick={onToggle}
        className="
          w-full flex items-center gap-2.5 px-3 py-2 text-[14px]
          text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover
          transition-all duration-200 ease-out rounded-md
        "
      >
        {dark ? <Sun size={14} /> : <Moon size={14} />}
        <span>{dark ? t('user.light') : t('user.dark')}</span>
      </button>
    )
  }

  return (
    <button
      onClick={onToggle}
      className="
        p-1.5 rounded-md
        text-nd-text-secondary hover:text-nd-text-primary
        hover:bg-nd-hover
        transition-all duration-200 ease-out
        hover:translate-y-[-1px]
        active:scale-95
      "
      aria-label={dark ? t('user.light') : t('user.dark')}
      title={dark ? t('user.light') : t('user.dark')}
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}
