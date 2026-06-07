import { useEffect, useRef } from 'react'
import { FolderPlus, FilePlus, Pencil, Trash2, Share2 } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'

export interface ContextMenuItem {
  key: string
  label: string
  icon: 'folderPlus' | 'filePlus' | 'pencil' | 'trash' | 'share'
  destructive?: boolean
  onClick: () => void
}

interface ContextMenuProps {
  items: ContextMenuItem[]
  position: { x: number; y: number }
  onClose: () => void
}

const iconMap = {
  folderPlus: FolderPlus,
  filePlus: FilePlus,
  pencil: Pencil,
  trash: Trash2,
  share: Share2,
}

export default function ContextMenu({ items, position, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const { t } = useT()

  // Close on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  // Adjust position to stay in viewport
  const adjustedPos = { ...position }
  if (typeof window !== 'undefined') {
    if (adjustedPos.x + 180 > window.innerWidth) adjustedPos.x = window.innerWidth - 190
    if (adjustedPos.y + items.length * 36 > window.innerHeight) adjustedPos.y = window.innerHeight - items.length * 36 - 16
  }

  const getLabelKey = (key: string): string => {
    const map: Record<string, string> = {
      newFolder: 'menu.newFolder',
      newFile: 'menu.newFile',
      rename: 'menu.rename',
      delete: 'menu.delete',
      share: 'menu.share',
    }
    return map[key] ?? key
  }

  return (
    <div
      ref={menuRef}
      className="
        fixed z-[60] min-w-[160px]
        bg-nd-surface
        border border-nd-border
        rounded-lg shadow-nd-lg
        py-1
        animate-[scaleIn_150ms_ease-out]
      "
      style={{ left: adjustedPos.x, top: adjustedPos.y }}
      role="menu"
    >
      {items.map((item) => {
        const Icon = iconMap[item.icon]
        return (
          <button
            key={item.key}
            onClick={() => {
              item.onClick()
              onClose()
            }}
            className={`
              w-full flex items-center gap-2.5
              px-3 py-2 text-[14px]
              transition-all duration-150 ease-out
              ${item.destructive
                ? 'text-red-500 hover:bg-red-50'
                : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover'}
            `}
            role="menuitem"
          >
            <Icon size={14} />
            <span>{t(getLabelKey(item.key) as never)}</span>
          </button>
        )
      })}
    </div>
  )
}
