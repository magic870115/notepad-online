import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import { zh, type TranslationKey } from './zh'
import { en } from './en'

export type Locale = 'zh' | 'en'

const translations = { zh, en }

interface LocaleContextValue {
  locale: Locale
  setLocale: (l: Locale) => void
  t: (key: TranslationKey, params?: Record<string, string>) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

function getInitialLocale(): Locale {
  try {
    const stored = localStorage.getItem('nodepad-locale')
    if (stored === 'zh' || stored === 'en') return stored
  } catch { /* localStorage unavailable */ }
  // Default to Chinese
  return 'zh'
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(getInitialLocale)

  const handleSetLocale = useCallback((l: Locale) => {
    setLocale(l)
    try {
      localStorage.setItem('nodepad-locale', l)
    } catch { /* ignore */ }
  }, [])

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string>): string => {
      let text = translations[locale][key] ?? key
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          text = text.replace(`{${k}}`, v)
        }
      }
      return text
    },
    [locale],
  )

  return (
    <LocaleContext.Provider value={{ locale, setLocale: handleSetLocale, t }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useT() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useT must be used within LocaleProvider')
  return ctx
}
