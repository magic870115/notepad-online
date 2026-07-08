import { useState, useRef, useCallback } from 'react'
import {
  ChevronRight, Plus, FolderPlus, Trash2
} from 'lucide-react'
import type { FileNode, TreeDropPosition } from '../../types'
import { useT } from '../../i18n/LocaleContext'
import ContextMenu, { type ContextMenuItem } from '../ui/ContextMenu'
import {
  WordIcon,
  ExcelIcon,
  MarkdownIcon,
  TextIcon,
  FolderIcon,
} from '../ui/FileIcons'

interface SidebarProps {
  tree: FileNode[]
  activeFileId: string | null
  selectedNodeId: string | null
  onSelectFile: (node: FileNode) => void
  onToggleFolder: (nodeId: string) => void
  onRename: (nodeId: string, newName: string) => void
  onDelete: (nodeId: string) => void
  onShare: (nodeId: string) => void
  onDuplicate: (nodeId: string) => void
  onExport: (nodeId: string) => void
  onMove: (nodeId: string) => void
  onInfo: (nodeId: string) => void
  onCreateClick: (parentId: string | null, type: 'folder' | 'file') => void
  onDragMove: (nodeId: string, targetId: string | null, position?: TreeDropPosition) => void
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

function TreeNode({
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
  onDragMove,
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
  onDuplicate: (nodeId: string) => void
  onExport: (nodeId: string) => void
  onMove: (nodeId: string) => void
  onInfo: (nodeId: string) => void
  onCreateClick: (parentId: string | null, type: 'folder' | 'file') => void
  onDragMove: (nodeId: string, targetId: string | null, position?: TreeDropPosition) => void
}) {
  const { t } = useT()
  const [isHovered, setIsHovered] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(node.name)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const [dragOverPosition, setDragOverPosition] = useState<TreeDropPosition | null>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)
  const isActive = node.id === activeFileId
  const isSelected = node.id === selectedNodeId
  const isFolder = node.type === 'folder'

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }, [])

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsRenaming(true)
    setRenameValue(node.name)
    setTimeout(() => { renameInputRef.current?.focus(); renameInputRef.current?.select() }, 50)
  }, [node.name])

  const handleRenameSubmit = () => {
    if (renameValue.trim() && renameValue.trim() !== node.name) {
      onRename(node.id, renameValue.trim())
    }
    setIsRenaming(false)
  }

  // Drag handlers
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', node.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'

    const rect = e.currentTarget.getBoundingClientRect()
    const offsetY = e.clientY - rect.top
    if (isFolder) {
      if (offsetY < rect.height * 0.25) {
        setDragOverPosition('before')
      } else if (offsetY > rect.height * 0.75) {
        setDragOverPosition('after')
      } else {
        setDragOverPosition('inside')
      }
    } else {
      setDragOverPosition(offsetY < rect.height / 2 ? 'before' : 'after')
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.stopPropagation()
    setDragOverPosition(null)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const position = dragOverPosition ?? (isFolder ? 'inside' : 'after')
    setDragOverPosition(null)
    const draggedId = e.dataTransfer.getData('text/plain')
    if (draggedId && draggedId !== node.id) {
      onDragMove(draggedId, node.id, position)
    }
  }



  const menuItems: ContextMenuItem[] = isFolder
    ? [
        { key: 'newFolder', label: t('menu.newFolder'), icon: 'folderPlus', onClick: () => onCreateClick(node.id, 'folder') },
        { key: 'newFile', label: t('menu.newFile'), icon: 'filePlus', onClick: () => onCreateClick(node.id, 'file') },
        { key: 'rename', label: t('menu.rename'), icon: 'pencil', onClick: () => {
          setIsRenaming(true); setRenameValue(node.name)
          setTimeout(() => { renameInputRef.current?.focus(); renameInputRef.current?.select() }, 50)
        }},
        { key: 'delete', label: t('menu.delete'), icon: 'trash', destructive: true, onClick: () => onDelete(node.id) },
      ]
    : [
        { key: 'rename', label: t('menu.rename'), icon: 'pencil', onClick: () => {
          setIsRenaming(true); setRenameValue(node.name)
          setTimeout(() => { renameInputRef.current?.focus(); renameInputRef.current?.select() }, 50)
        }},
        { key: 'info', label: t('info.title'), icon: 'pencil', onClick: () => onInfo(node.id) },
        { key: 'duplicate', label: t('menu.duplicate'), icon: 'filePlus', onClick: () => onDuplicate(node.id) },
        { key: 'moveTo', label: t('menu.moveTo'), icon: 'folderPlus', onClick: () => onMove(node.id) },
        { key: 'export', label: t('menu.export'), icon: 'share', onClick: () => onExport(node.id) },
        { key: 'share', label: t('menu.share'), icon: 'share', onClick: () => onShare(node.id) },
        { key: 'delete', label: t('menu.delete'), icon: 'trash', destructive: true, onClick: () => onDelete(node.id) },
      ]

  return (
    <div>
      <div
        draggable={true}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          group relative flex items-center gap-2 py-1.5 cursor-pointer select-none
          rounded-md my-0.5 px-2
          transition-all duration-200 ease-out
          hover:translate-y-[-0.5px]
          active:scale-[0.98]
          ${dragOverPosition === 'inside'
            ? 'bg-nd-accent-muted/20 ring-1 ring-nd-accent scale-[1.01]'
            : isSelected
              ? 'bg-nd-accent/10 text-nd-accent font-semibold shadow-sm shadow-nd-accent/5'
              : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover/60'
          }
        `}
        style={{ paddingLeft: `${depth * 16 + 8}px`, paddingRight: '8px' }}
        onClick={() => {
          onSelectFile(node)
        }}
        onContextMenu={handleContextMenu}
        onDoubleClick={handleDoubleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        role={isFolder ? 'button' : 'option'}
        aria-expanded={isFolder ? node.expanded : undefined}
        aria-selected={isActive || undefined}
      >
        {dragOverPosition === 'before' && (
          <div className="absolute left-2 right-2 top-0 h-0.5 rounded-full bg-nd-accent" />
        )}
        {dragOverPosition === 'after' && (
          <div className="absolute left-2 right-2 bottom-0 h-0.5 rounded-full bg-nd-accent" />
        )}

        {isFolder ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onToggleFolder(node.id)
            }}
            className="
              flex h-5 w-5 shrink-0 items-center justify-center rounded
              text-nd-text-tertiary transition-colors duration-150
              hover:bg-nd-hover hover:text-nd-text-primary
              focus:outline-none focus-visible:ring-2 focus-visible:ring-nd-accent/50
            "
            aria-label={node.expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
            aria-expanded={node.expanded}
          >
            <ChevronRight
              size={14}
              className={`
                transition-transform duration-200 ease-out
                ${node.expanded ? 'rotate-90' : 'rotate-0'}
                ${isHovered ? 'text-nd-text-primary' : 'text-nd-text-tertiary'}
              `}
            />
          </button>
        ) : (
          <div className="h-5 w-5 shrink-0" />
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
              if (e.key === 'Escape') { setRenameValue(node.name); setIsRenaming(false) }
            }}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 min-w-0 px-1.5 py-0.5 text-[14px] text-nd-text-primary bg-nd-surface border border-nd-accent rounded-md outline-none"
          />
        ) : (
          <span className="truncate text-[14px] leading-tight">{node.name}</span>
        )}

        {isHovered && !isRenaming ? (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(node.id)
            }}
            className="
              ml-auto p-1 rounded hover:bg-nd-hover text-nd-text-tertiary hover:text-red-500
              transition-colors duration-150 active:scale-95 shrink-0 cursor-pointer
            "
            title={t('sidebar.delete') || 'Delete'}
            aria-label={`Delete ${node.name}`}
          >
            <Trash2 size={13} />
          </button>
        ) : (
          isActive && !isRenaming && (
            <div className="ml-auto h-1.5 w-1.5 rounded-full bg-nd-accent shrink-0" />
          )
        )}

        {/* Drag over indicator */}
        {dragOverPosition === 'inside' && (
          <div className="text-[10px] text-nd-accent font-medium ml-1 shrink-0">Drop</div>
        )}
      </div>

      {isFolder && node.expanded && node.children && (
        <div className="overflow-hidden" style={{ animation: 'expandIn 200ms ease-out' }}>
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} depth={depth + 1}
              activeFileId={activeFileId}
              selectedNodeId={selectedNodeId}
              onSelectFile={onSelectFile} onToggleFolder={onToggleFolder}
              onRename={onRename} onDelete={onDelete} onShare={onShare}
              onDuplicate={onDuplicate} onExport={onExport}
              onMove={onMove} onInfo={onInfo}
              onCreateClick={onCreateClick} onDragMove={onDragMove}
            />
          ))}
        </div>
      )}

      {contextMenu && (
        <ContextMenu items={menuItems} position={contextMenu} onClose={() => setContextMenu(null)} />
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

export default function Sidebar({
  tree, activeFileId, selectedNodeId, onSelectFile, onToggleFolder,
  onRename, onDelete, onShare, onDuplicate, onExport, onMove, onInfo,
  onCreateClick, onDragMove,
}: SidebarProps) {
  const { t } = useT()
  const [showPlusMenu, setShowPlusMenu] = useState(false)
  const plusRef = useRef<HTMLDivElement>(null)

  const targetParentId = getTargetFolderId(tree, selectedNodeId)

  return (
    <aside className="h-full flex flex-col bg-transparent w-full">
      {/* Workspace label */}
      <div className="px-4 pt-6 pb-3 flex items-center justify-between">
        <h2 className="text-caption font-medium text-nd-text-tertiary uppercase tracking-wider">
          {t('sidebar.workspace')}
        </h2>
        <div className="relative" ref={plusRef}>
          <button
            onClick={() => setShowPlusMenu(!showPlusMenu)}
            className="
              p-1 rounded-md
              text-nd-text-tertiary hover:text-nd-text-primary
              hover:bg-nd-hover
              transition-all duration-200 ease-out
              hover:translate-y-[-0.5px] active:scale-95
            "
            aria-label="Create new"
            title="Create new"
          >
            <Plus size={16} />
          </button>

          {/* Plus dropdown */}
          {showPlusMenu && (
            <div className="absolute right-0 top-full mt-1 z-50">
              {/* Click-away backdrop */}
              <div className="fixed inset-0" onClick={() => setShowPlusMenu(false)} />
              <div className="
                relative bg-nd-surface border border-nd-border
                rounded-lg shadow-nd-lg py-1 min-w-[140px]
                animate-[scaleIn_150ms_ease-out]
              ">
                <button
                  onClick={() => { setShowPlusMenu(false); onCreateClick(targetParentId, 'file') }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[14px] text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover transition-all duration-150"
                >
                  <Plus size={14} />
                  <span>{t('sidebar.newFile')}</span>
                </button>
                <button
                  onClick={() => { setShowPlusMenu(false); onCreateClick(targetParentId, 'folder') }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[14px] text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover transition-all duration-150"
                >
                  <FolderPlus size={14} />
                  <span>{t('sidebar.newFolder')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tree or empty state */}
      {tree.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 pb-12 text-center">
          <div className="p-3 rounded-full bg-nd-hover mb-3">
            <Plus size={20} className="text-nd-text-tertiary" />
          </div>
          <p className="text-[14px] font-medium text-nd-text-secondary mb-1">
            {t('empty.workspaceTitle')}
          </p>
          <p className="text-[12px] text-nd-text-tertiary mb-4">
            {t('empty.workspaceDesc')}
          </p>
          <button
            onClick={() => onCreateClick(null, 'file')}
            className="px-4 py-2 text-[13px] font-medium text-white bg-nd-accent hover:bg-nd-accent-hover rounded-lg transition-all duration-200 ease-out hover:translate-y-[-1px] active:scale-95"
          >
            {t('empty.workspaceAction')}
          </button>
        </div>
      ) : (
        <nav
          className="flex-1 overflow-y-auto px-2 pb-6"
          aria-label="Workspace navigation"
          onDragOver={(e) => { e.preventDefault() }}
          onDrop={(e) => {
            e.preventDefault()
            const draggedId = e.dataTransfer.getData('text/plain')
            if (draggedId) onDragMove(draggedId, null, 'inside')
          }}
        >
          {tree.map((node) => (
            <TreeNode key={node.id} node={node} depth={0}
              activeFileId={activeFileId}
              selectedNodeId={selectedNodeId}
              onSelectFile={onSelectFile} onToggleFolder={onToggleFolder}
              onRename={onRename} onDelete={onDelete} onShare={onShare}
              onDuplicate={onDuplicate} onExport={onExport}
              onMove={onMove} onInfo={onInfo}
              onCreateClick={onCreateClick} onDragMove={onDragMove}
            />
          ))}
        </nav>
      )}

      <div className="h-4 lg:h-0" />
    </aside>
  )
}
