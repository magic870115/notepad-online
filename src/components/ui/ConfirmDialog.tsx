import { useEffect, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useT()
  const cancelRef = useRef<HTMLButtonElement>(null)

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    if (open) {
      document.addEventListener('keydown', handleKey)
      setTimeout(() => cancelRef.current?.focus(), 100)
    }
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/8 transition-opacity duration-300 ease-out"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div
        className="
          relative z-10 w-full max-w-[360px]
          bg-nd-surface
          border border-nd-border
          rounded-xl shadow-nd-xl
          animate-[scaleIn_200ms_ease-out]
        "
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Icon */}
        <div className="flex justify-center pt-6 pb-2">
          <div className="p-3 rounded-full bg-red-50">
            <AlertTriangle size={22} className="text-red-500" />
          </div>
        </div>

        {/* Content */}
        <div className="px-6 pb-6 text-center">
          <h3 className="text-[17px] font-semibold text-nd-text-primary mb-1.5">
            {title}
          </h3>
          <p className="text-[14px] text-nd-text-secondary leading-relaxed">
            {message}
          </p>

          {/* Actions */}
          <div className="flex items-center justify-center gap-2.5 mt-6">
            <button
              ref={cancelRef}
              onClick={onCancel}
              className="
                px-5 py-2 text-[14px] font-medium
                text-nd-text-secondary hover:text-nd-text-primary
                hover:bg-nd-hover rounded-lg
                transition-all duration-200 ease-out
                active:scale-95
              "
            >
              {t('confirm.cancel')}
            </button>
            <button
              onClick={onConfirm}
              className={`
                px-5 py-2 text-[14px] font-medium text-white
                rounded-lg
                transition-all duration-200 ease-out
                hover:translate-y-[-1px]
                active:scale-95
                ${destructive
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-nd-accent hover:bg-nd-accent-hover'}
              `}
            >
              {confirmLabel ?? t('confirm.delete')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
