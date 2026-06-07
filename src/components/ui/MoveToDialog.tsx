import { useState, useEffect, useRef, useMemo } from 'react'
import { X, Folder } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'
import type { FileNode } from '../../types'

interface MoveToDialogProps {
  open: boolean
  tree: FileNode[]
  currentNodeId: string
  onClose: () => void
  onMove: (targetFolderId: string | null) => void
}

function collectFolders(nodes: FileNode[], parentPath = ''): { id: string; name: string; path: string }[] {
  const results: { id: string; name: string; path: string }[] = []
  for (const node of nodes) {
    if (node.type === 'folder') {
      const path = parentPath ? `${parentPath} / ${node.name}` : node.name
      results.push({ id: node.id, name: node.name, path })
      if (node.children) {
        results.push(...collectFolders(node.children, path))
      }
    }
  }
  return results
}

export default function MoveToDialog({ open, tree, currentNodeId, onClose, onMove }: MoveToDialogProps) {
  const { t } = useT()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const folders = useMemo(
    () => collectFolders(tree).filter((f) => f.id !== currentNodeId),
    [tree, currentNodeId],
  )

  useEffect(() => {
    if (open) setSelectedId(null)
  }, [open])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/8" onClick={onClose} />
      <div
        ref={dialogRef}
        className="
          relative z-10 w-full max-w-[380px]
          bg-nd-surface border border-nd-border
          rounded-xl shadow-nd-xl
          animate-[scaleIn_200ms_ease-out]
        "
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-[17px] font-semibold text-nd-text-primary">
            {t('move.title')}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover transition-all duration-200 active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pb-6">
          {/* Root option */}
          <button
            onClick={() => setSelectedId(null)}
            className={`
              w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1
              text-[14px] transition-all duration-150
              ${selectedId === null
                ? 'bg-nd-accent-muted/10 text-nd-accent font-medium'
                : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover'}
            `}
          >
            <Folder size={15} />
            <span>{t('move.root')}</span>
            {selectedId === null && (
              <div className="ml-auto h-1.5 w-1.5 rounded-full bg-nd-accent" />
            )}
          </button>

          {/* Folder list */}
          <div className="max-h-[240px] overflow-y-auto">
            {folders.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedId(f.id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5
                  text-[14px] transition-all duration-150
                  ${selectedId === f.id
                    ? 'bg-nd-accent-muted/10 text-nd-accent font-medium'
                    : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover'}
                `}
              >
                <Folder size={15} className="shrink-0" />
                <div className="flex-1 min-w-0 text-left">
                  <p className="truncate">{f.name}</p>
                  <p className="text-[11px] text-nd-text-tertiary truncate">{f.path}</p>
                </div>
                {selectedId === f.id && (
                  <div className="h-1.5 w-1.5 rounded-full bg-nd-accent shrink-0" />
                )}
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 mt-4">
            <button
              onClick={onClose}
              className="px-4 py-2 text-[14px] font-medium text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover rounded-lg transition-all duration-200 active:scale-95"
            >
              {t('misc.cancel')}
            </button>
            <button
              onClick={() => onMove(selectedId)}
              className="px-5 py-2 text-[14px] font-medium text-white bg-nd-accent hover:bg-nd-accent-hover rounded-lg transition-all duration-200 hover:translate-y-[-1px] active:scale-95"
            >
              {t('move.title')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
