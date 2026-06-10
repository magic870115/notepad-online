import { useState, useEffect, useRef, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'
import type { FileType } from '../../types'
import {
  WordIcon,
  ExcelIcon,
  MarkdownIcon,
  TextIcon,
  FolderIcon,
} from './FileIcons'

interface CreateDialogProps {
  open: boolean
  type: 'folder' | 'file'
  parentName?: string
  onClose: () => void
  onCreate: (name: string, fileType?: FileType) => void
}

export default function CreateDialog({
  open,
  type,
  parentName,
  onClose,
  onCreate,
}: CreateDialogProps) {
  const { t } = useT()
  const [name, setName] = useState('')
  const [fileType, setFileType] = useState<FileType>('markdown')
  const [status, setStatus] = useState<'idle' | 'loading'>('idle')
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      setName('')
      setFileType('markdown')
      setStatus('idle')
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open])

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setStatus('loading')
    setTimeout(() => {
      onCreate(name.trim(), type === 'file' ? fileType : undefined)
    }, 300)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/8 transition-opacity duration-300 ease-out"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        className="
          relative z-10 w-full max-w-[380px]
          bg-nd-surface
          border border-nd-border
          rounded-xl shadow-nd-xl
          animate-[scaleIn_200ms_ease-out]
        "
        role="dialog"
        aria-modal="true"
        aria-label={t('create.title', {
          type: type === 'folder' ? t('create.folder') : t('create.file'),
        })}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-0">
          <div className="flex items-center gap-2.5">
            {type === 'folder' ? (
              <FolderIcon expanded={false} />
            ) : (
              <MarkdownIcon />
            )}
            <h2 className="text-[17px] font-semibold text-nd-text-primary">
              {t('create.title', {
                type: type === 'folder' ? t('create.folder') : t('create.file'),
              })}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="
              p-1.5 rounded-md
              text-nd-text-secondary hover:text-nd-text-primary
              hover:bg-nd-hover
              transition-all duration-200 ease-out
              active:scale-95
            "
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {parentName && (
          <p className="px-6 pt-1.5 text-caption text-nd-text-tertiary">
            in {parentName}
          </p>
        )}

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5">
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('create.namePlaceholder')}
            className="
              w-full px-3 py-2.5
              text-[15px] text-nd-text-primary
              bg-nd-bg border border-nd-border rounded-lg
              outline-none
              transition-all duration-200 ease-out
              focus:border-nd-accent focus:ring-1 focus:ring-nd-accent
              placeholder:text-nd-text-tertiary
            "
          />

          {/* File type selector (only for files) */}
          {type === 'file' && (
            <div className="mt-4">
              <label className="text-caption font-medium text-nd-text-secondary mb-2 block">
                {t('create.typeLabel')}
              </label>
              <div className="grid grid-cols-2 sm:flex gap-2">
                {([
                  ['markdown', t('create.markdown'), MarkdownIcon],
                  ['word', t('create.word'), WordIcon],
                  ['excel', t('create.excel'), ExcelIcon],
                  ['text', t('create.text'), TextIcon],
                ] as const).map(([ft, label, Icon]) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => setFileType(ft)}
                    className={`
                      flex-1 py-2 px-1 text-[12px] font-medium
                      rounded-lg border flex flex-col items-center gap-1.5
                      transition-all duration-200 ease-out shrink-0
                      ${fileType === ft
                        ? 'border-nd-accent bg-nd-accent-muted/10 text-nd-accent'
                        : 'border-nd-border text-nd-text-secondary hover:border-nd-border hover:text-nd-text-primary hover:bg-nd-hover'}
                    `}
                  >
                    <Icon />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="
                px-4 py-2 text-[14px] font-medium
                text-nd-text-secondary hover:text-nd-text-primary
                hover:bg-nd-hover rounded-lg
                transition-all duration-200 ease-out
                active:scale-95
              "
            >
              {t('create.cancel')}
            </button>
            <button
              type="submit"
              disabled={!name.trim() || status === 'loading'}
              className="
                px-5 py-2 text-[14px] font-medium text-white
                bg-nd-accent hover:bg-nd-accent-hover
                rounded-lg
                transition-all duration-200 ease-out
                hover:translate-y-[-1px]
                active:scale-95
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              {status === 'loading' ? '...' : t('create.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
