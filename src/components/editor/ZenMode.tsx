import { useEffect, type ReactNode } from 'react'

interface ZenModeProps {
  enabled: boolean
  onExit: () => void
  children: ReactNode
}

export default function ZenMode({ enabled, onExit, children }: ZenModeProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && enabled) {
        onExit()
      }
    }
    if (enabled) {
      document.addEventListener('keydown', handleKey)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [enabled, onExit])

  if (!enabled) return <>{children}</>

  return (
    <div className="h-full flex flex-col bg-nd-bg">
      {/* Minimal top bar with exit button */}
      <div className="absolute top-3 right-4 z-10">
        <button
          onClick={onExit}
          className="
            px-3 py-1.5 text-[13px] font-medium
            text-nd-text-secondary hover:text-nd-text-primary
            bg-nd-surface/80 backdrop-blur-sm
            border border-nd-border
            rounded-lg shadow-nd-sm
            transition-all duration-200 ease-out
            hover:translate-y-[-1px]
            active:scale-95
          "
        >
          Exit Zen Mode · Esc
        </button>
      </div>

      {/* Full-screen editor */}
      <div className="flex-1 overflow-hidden">
        {children}
      </div>
    </div>
  )
}
