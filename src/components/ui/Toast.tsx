import { useEffect, useState, useCallback } from 'react'
import { Check, X } from 'lucide-react'

interface Toast {
  id: number
  message: string
  type: 'success' | 'error'
}

let toastId = 0
let addToastExternal: ((message: string, type: 'success' | 'error') => void) | null = null

export function showToast(message: string, type: 'success' | 'error' = 'success') {
  addToastExternal?.(message, type)
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])

  const addToast = useCallback((message: string, type: 'success' | 'error') => {
    const id = ++toastId
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 2500)
  }, [])

  useEffect(() => {
    addToastExternal = addToast
    return () => { addToastExternal = null }
  }, [addToast])

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none">
      {toasts.map((toast, i) => (
        <div
          key={toast.id}
          className={`
            pointer-events-auto
            flex items-center gap-2 px-4 py-2.5
            rounded-lg shadow-nd-lg
            text-[14px] font-medium
            animate-[slideUp_300ms_ease-out]
            ${toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-600 border border-red-200'}
          `}
          style={{
            animation: `slideUp 300ms ease-out, fadeOut 200ms ease-in ${2300 - i * 100}ms forwards`
          }}
        >
          {toast.type === 'success' ? (
            <Check size={15} />
          ) : (
            <X size={15} />
          )}
          {toast.message}
        </div>
      ))}
    </div>
  )
}
