import { useEffect, useRef, useCallback, useState } from 'react'
import { X, ChevronRight, Plus } from 'lucide-react'
import type { FileNode } from '../../types'
import { useT } from '../../i18n/LocaleContext'
import ContextMenu, { type ContextMenuItem } from '../ui/ContextMenu'
import {
  WordIcon,
  ExcelIcon,
  MarkdownIcon,
  TextIcon,
  FolderIcon,
} from '../ui/FileIcons'

interface MobileDrawerProps {
  open: boolean
  onClose: () => void
  tree: FileNode[]
  activeFileId: string | null
  selectedNodeId: string | null
  onSelectFile: (node: FileNode) => void
  onToggleFolder: (nodeId: string) => void
  onRename: (nodeId: string, newName: string) => void
  onDelete: (nodeId: string) => void
  onShare: (nodeId: string) => void
  onDuplicate?: (nodeId: string) => void
  onExport?: (nodeId: string) => void
  onMove?: (nodeId: string) => void
  onInfo?: (nodeId: string) => void
  onCreateClick: (parentId: string | null, type: 'folder' | 'file') => void
}

function FileIcon({ fileType }: { fileType?: string }) {
  switch (fileType) {
    case 'excel':
      return <ExcelIcon />
    case 'markdown':
      return <MarkdownIcon />
    case 'word':
      return <WordIcon />
    case 'text':
      return <TextIcon />
    default:
      return <TextIcon />
  }
}

function DrawerTreeNode({
  node,
  depth,
  activeFileId,
  selectedNodeId,
  onSelectFile,
  onToggleFolder,
  onRename,
  onDelete,
  onShare,
  onDuplicate,
  onExport,
  onMove,
  onInfo,
  onCreateClick,
  onClose,
}: {
  node: FileNode
  depth: number
  activeFileId: string | null
  selectedNodeId: string | null
  onSelectFile: (node: FileNode) => void
  onToggleFolder: (nodeId: string) => void
  onRename: (nodeId: string, newName: string) => void
  onDelete: (nodeId: string) => void
  onShare: (nodeId: string) => void
  onDuplicate?: (nodeId: string) => void
  onExport?: (nodeId: string) => void
  onMove?: (nodeId: string) => void
  onInfo?: (nodeId: string) => void
  onCreateClick: (parentId: string | null, type: 'folder' | 'file') => void
  onClose: () => void
}) {
  const { t } = useT()
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(node.name)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)
  const isActive = node.id === activeFileId
  const isSelected = node.id === selectedNodeId
  const isFolder = node.type === 'folder'

  const handleTouchStart = useCallback(() => {
    longPressTimer.current = setTimeout(() => {
      setContextMenu({ x: window.innerWidth / 2 - 80, y: window.innerHeight / 2 - 60 })
    }, 500)
  }, [])

  const handleTouchEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }, [])

  const menuItems: ContextMenuItem[] = isFolder
    ? [
        { key: 'newFolder', label: t('menu.newFolder'), icon: 'folderPlus', onClick: () => onCreateClick(node.id, 'folder') },
        { key: 'newFile', label: t('menu.newFile'), icon: 'filePlus', onClick: () => onCreateClick(node.id, 'file') },
        { key: 'rename', label: t('menu.rename'), icon: 'pencil', onClick: () => {
          setIsRenaming(true)
          setRenameValue(node.name)
          setTimeout(() => { renameInputRef.current?.focus(); renameInputRef.current?.select() }, 50)
        }},
        { key: 'delete', label: t('menu.delete'), icon: 'trash', destructive: true, onClick: () => onDelete(node.id) },
      ]
    : [
        { key: 'rename', label: t('menu.rename'), icon: 'pencil', onClick: () => {
          setIsRenaming(true); setRenameValue(node.name)
          setTimeout(() => { renameInputRef.current?.focus(); renameInputRef.current?.select() }, 50)
        }},
        { key: 'info', label: t('info.title'), icon: 'pencil', onClick: () => onInfo?.(node.id) },
        { key: 'duplicate', label: t('menu.duplicate'), icon: 'filePlus', onClick: () => onDuplicate?.(node.id) },
        { key: 'moveTo', label: t('menu.moveTo'), icon: 'folderPlus', onClick: () => onMove?.(node.id) },
        { key: 'export', label: t('menu.export'), icon: 'share', onClick: () => onExport?.(node.id) },
        { key: 'share', label: t('menu.share'), icon: 'share', onClick: () => onShare(node.id) },
        { key: 'delete', label: t('menu.delete'), icon: 'trash', destructive: true, onClick: () => onDelete(node.id) },
      ]

  const handleRenameSubmit = () => {
    if (renameValue.trim() && renameValue.trim() !== node.name) {
      onRename(node.id, renameValue.trim())
    }
    setIsRenaming(false)
  }

  return (
    <div>
      <div
        className={`
          flex items-center gap-3 py-2 px-3 my-0.5 cursor-pointer select-none
          rounded-lg transition-all duration-200 ease-out
          active:scale-[0.98]
          ${isSelected
            ? 'bg-nd-accent/10 text-nd-accent font-medium'
            : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover/60'}
        `}
        style={{ paddingLeft: `${depth * 20 + 16}px`, paddingRight: '16px' }}
        onClick={() => {
          onSelectFile(node)
          if (!isFolder) {
            onClose()
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchEnd}
        role={isFolder ? 'button' : 'option'}
        aria-expanded={isFolder ? node.expanded : undefined}
        aria-selected={isActive || undefined}
      >
        {isFolder && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onToggleFolder(node.id)
            }}
            className="
              flex h-6 w-6 shrink-0 items-center justify-center rounded
              text-nd-text-tertiary transition-colors duration-150
              hover:bg-nd-hover hover:text-nd-text-primary
              focus:outline-none focus-visible:ring-2 focus-visible:ring-nd-accent/50
            "
            aria-label={node.expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
            aria-expanded={node.expanded}
          >
            <ChevronRight
              size={16}
              className={`
                transition-transform duration-200 ease-out
                ${node.expanded ? 'rotate-90' : 'rotate-0'}
              `}
            />
          </button>
        )}

        {isFolder ? (
          <FolderIcon expanded={!!node.expanded} />
        ) : (
          <FileIcon fileType={node.fileType} />
        )}

        {isRenaming ? (
          <input
            ref={renameInputRef}
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRenameSubmit()
              if (e.key === 'Escape') {
                setRenameValue(node.name)
                setIsRenaming(false)
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="
              flex-1 min-w-0 px-2 py-1
              text-[15px] text-nd-text-primary
              bg-nd-surface border border-nd-accent rounded-md
              outline-none
            "
          />
        ) : (
          <span className="text-[15px]">{node.name}</span>
        )}

        {isActive && (
          <div className="ml-auto h-2 w-2 rounded-full bg-nd-accent shrink-0" />
        )}
      </div>

      {isFolder && node.expanded && node.children && (
        <div
          className="overflow-hidden"
          style={{ animation: 'expandIn 200ms ease-out' }}
        >
          {node.children.map((child) => (
            <DrawerTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              activeFileId={activeFileId}
              selectedNodeId={selectedNodeId}
              onSelectFile={onSelectFile}
              onToggleFolder={onToggleFolder}
              onRename={onRename}
              onDelete={onDelete}
              onShare={onShare}
              onDuplicate={onDuplicate}
              onExport={onExport}
              onMove={onMove}
              onInfo={onInfo}
              onCreateClick={onCreateClick}
              onClose={onClose}
            />
          ))}
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          items={menuItems}
          position={contextMenu}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  )
}

function getTargetFolderId(nodes: FileNode[], activeId: string | null): string | null {
  if (!activeId) return null

  function findNode(list: FileNode[]): FileNode | null {
    for (const node of list) {
      if (node.id === activeId) return node
      if (node.children) {
        const found = findNode(node.children)
        if (found) return found
      }
    }
    return null
  }

  const node = findNode(nodes)
  if (node) {
    if (node.type === 'folder') return node.id

    // Find parent ID for file
    function findParent(list: FileNode[], childId: string, currentParent: string | null = null): string | null {
      for (const n of list) {
        if (n.id === childId) return currentParent
        if (n.children) {
          const found = findParent(n.children, childId, n.id)
          if (found !== null) return found
        }
      }
      return null
    }
    return findParent(nodes, activeId)
  }
  return null
}

export default function MobileDrawer({
  open,
  onClose,
  tree,
  activeFileId,
  selectedNodeId,
  onSelectFile,
  onToggleFolder,
  onRename,
  onDelete,
  onShare,
  onDuplicate,
  onExport,
  onMove,
  onInfo,
  onCreateClick,
}: MobileDrawerProps) {
  const { t } = useT()
  const drawerRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)

  // Close on Escape
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }, [onClose])

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, handleKeyDown])

  // Swipe to close
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const delta = e.changedTouches[0].clientX - touchStartX.current
      if (delta < -60) onClose()
      touchStartX.current = null
    }
  }

  const targetParentId = getTargetFolderId(tree, selectedNodeId)

  return (
    <div className="fixed inset-0 z-40 lg:hidden pointer-events-none">
      {/* Backdrop */}
      <div
        className={`
          absolute inset-0 bg-black/8
          transition-opacity duration-300 ease-out
          ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}
        `}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        className={`
          absolute inset-y-0 left-0 w-[280px] max-w-[85vw]
          bg-nd-surface border-r border-nd-border
          flex flex-col
          transition-transform duration-350 ease-out
          ${open ? 'pointer-events-auto translate-x-0' : 'pointer-events-none -translate-x-full'}
        `}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation drawer"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 h-12 border-b border-nd-border shrink-0">
          <h2 className="text-caption font-medium text-nd-text-tertiary uppercase tracking-wider">
            {t('sidebar.workspace')}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onCreateClick(targetParentId, 'file')}
              className="
                p-2 rounded-md
                text-nd-text-secondary hover:text-nd-text-primary
                hover:bg-nd-hover
                transition-all duration-200 ease-out
                active:scale-95
              "
              aria-label={t('sidebar.newFile')}
            >
              <Plus size={17} />
            </button>
            <button
              onClick={onClose}
              className="
                p-2 rounded-md
                text-nd-text-secondary hover:text-nd-text-primary
                hover:bg-nd-hover
                transition-all duration-200 ease-out
                active:scale-95
              "
              aria-label="Close drawer"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Tree */}
        <nav className="flex-1 overflow-y-auto py-2" aria-label="Mobile workspace navigation">
          {tree.map((node) => (
            <DrawerTreeNode
              key={node.id}
              node={node}
              depth={0}
              activeFileId={activeFileId}
              selectedNodeId={selectedNodeId}
              onSelectFile={onSelectFile}
              onToggleFolder={onToggleFolder}
              onRename={onRename}
              onDelete={onDelete}
              onShare={onShare}
              onDuplicate={onDuplicate}
              onExport={onExport}
              onMove={onMove}
              onInfo={onInfo}
              onCreateClick={onCreateClick}
              onClose={onClose}
            />
          ))}
        </nav>

        {/* Bottom safe area */}
        <div className="h-6" />
      </div>
    </div>
  )
}
