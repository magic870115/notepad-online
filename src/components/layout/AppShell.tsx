import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import type { FileNode, ActiveDocument, DocumentContent, FileType, TreeDropPosition } from '../../types'
import { collaborators } from '../../data/mock'
import { useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/LocaleContext'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import MobileDrawer from './MobileDrawer'
import ZenMode from '../editor/ZenMode'
import dynamic from 'next/dynamic'
import { useUser } from '@clerk/nextjs'

const EditorLoading = () => {
  const { t } = useT()
  return (
    <div className="h-full flex items-center justify-center text-nd-text-tertiary">
      <div className="flex flex-col items-center gap-3">
        <div className="w-5 h-5 rounded-full border-2 border-nd-accent border-t-transparent animate-spin" />
        <p className="text-xs">{t('editor.loadingEditor')}</p>
      </div>
    </div>
  )
}

const DynamicEditor = dynamic(() => import('../editor/DynamicEditor'), {
  ssr: false,
  loading: () => <EditorLoading />
})
import CreateDialog from '../ui/CreateDialog'
import ConfirmDialog from '../ui/ConfirmDialog'
import ShareDialog from '../ui/ShareDialog'
import SearchPalette from '../ui/SearchPalette'
import NoteInfoPanel from '../ui/NoteInfoPanel'
import MoveToDialog from '../ui/MoveToDialog'
import ToastContainer, { showToast } from '../ui/Toast'

const COLLAPSED_FOLDERS_KEY = 'nodepad-collapsed-folders'

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) as T : fallback
  } catch {
    return fallback
  }
}

function writeLocalJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // localStorage may be unavailable in private or restricted contexts.
  }
}

function applyTreePreferences(
  nodes: FileNode[],
  collapsedFolders: Set<string>
): FileNode[] {
  return nodes.map((node) => {
    if (node.type !== 'folder') return node

    return {
      ...node,
      expanded: !collapsedFolders.has(node.id),
      children: node.children ? applyTreePreferences(node.children, collapsedFolders) : undefined,
    }
  })
}

function getChildrenForParent(nodes: FileNode[], parentId: string | null): FileNode[] | null {
  if (parentId === null) return nodes

  const parent = findNodeById(nodes, parentId)
  return parent?.children ?? null
}

function moveIdInOrder(ids: string[], nodeId: string, targetId: string | null, position: TreeDropPosition): string[] {
  const withoutDragged = ids.filter((id) => id !== nodeId)
  if (!targetId || position === 'inside') return [...withoutDragged, nodeId]

  const targetIndex = withoutDragged.indexOf(targetId)
  if (targetIndex === -1) return [...withoutDragged, nodeId]

  const insertIndex = position === 'before' ? targetIndex : targetIndex + 1
  return [
    ...withoutDragged.slice(0, insertIndex),
    nodeId,
    ...withoutDragged.slice(insertIndex),
  ]
}

function buildSortOrderUpdates(orderedIds: string[]): { id: string; sortOrder: number }[] {
  return orderedIds.map((id, index) => ({ id, sortOrder: index }))
}

function findNodeById(nodes: FileNode[], id: string): FileNode | null {
  for (const node of nodes) {
    if (node.id === id) return node
    if (node.children) {
      const found = findNodeById(node.children, id)
      if (found) return found
    }
  }
  return null
}

function findParentId(nodes: FileNode[], id: string, currentParentId: string | null = null): string | null {
  for (const node of nodes) {
    if (node.id === id) return currentParentId
    if (node.children) {
      const found = findParentId(node.children, id, node.id)
      if (found !== null) return found
    }
  }
  return null
}

function getBreadcrumbs(nodes: FileNode[], targetId: string): string[] {
  const crumbs: string[] = []
  function walk(nodes: FileNode[], path: string[]): boolean {
    for (const node of nodes) {
      const newPath = [...path, node.name]
      if (node.id === targetId) {
        crumbs.push(...newPath)
        return true
      }
      if (node.children && walk(node.children, newPath)) {
        return true
      }
    }
    return false
  }
  walk(nodes, [])
  return crumbs
}

function getBreadcrumbNodeIds(nodes: FileNode[], targetId: string): string[] {
  const ids: string[] = []
  function walk(nodes: FileNode[], path: string[]): boolean {
    for (const node of nodes) {
      const newPath = [...path, node.id]
      if (node.id === targetId) {
        ids.push(...newPath)
        return true
      }
      if (node.children && walk(node.children, newPath)) {
        return true
      }
    }
    return false
  }
  walk(nodes, [])
  return ids
}

interface AppShellProps {
  locale: Locale
  dark: boolean
  theme: 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight'
  onChangeLocale: (locale: Locale) => void
  onToggleDark: () => void
  onThemeChange: (theme: 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight') => void
  onPreviewShare: (doc: { fileName: string; fileType: FileType; content: DocumentContent; permission: 'view' | 'comment' | 'edit' }) => void
  onLogout: () => void
}

export default function AppShell({ locale, dark, theme, onChangeLocale, onToggleDark, onThemeChange, onPreviewShare }: AppShellProps) {
  const { t } = useT()
  const { isLoaded: isUserLoaded, isSignedIn } = useUser()
  const handleToggleLocale = useCallback(() => {
    onChangeLocale(locale === 'zh' ? 'en' : 'zh')
  }, [locale, onChangeLocale])
  const [tree, setTree] = useState<FileNode[]>([])
  const [activeFileId, setActiveFileId] = useState<string>('')
  const [selectedNodeId, setSelectedNodeId] = useState<string>('')
  const [activeDoc, setActiveDoc] = useState<ActiveDocument | null>(null)
  const [isTreeLoading, setIsTreeLoading] = useState(true)
  const [isDocLoading, setIsDocLoading] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'synced' | 'saving' | 'saved'>('synced')

  // Dialog states
  const [createDialog, setCreateDialog] = useState<{ open: boolean; parentId: string | null; type: 'folder' | 'file' }>({ open: false, parentId: null, type: 'file' })
  const [deleteTarget, setDeleteTarget] = useState<{ open: boolean; nodeId: string | null; nodeName: string }>({ open: false, nodeId: null, nodeName: '' })
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [infoNodeId, setInfoNodeId] = useState<string | null>(null)
  const [moveNodeId, setMoveNodeId] = useState<string | null>(null)
  const [zenMode, setZenMode] = useState(false)
  const [activeCollaborators, setActiveCollaborators] = useState<any[]>([])

  // Reset collaborators when active document changes
  useEffect(() => {
    setActiveCollaborators([])
  }, [activeFileId])



  // Dynamically calculate word count of activeDoc content
  const activeDocWordCount = useMemo(() => {
    if (!activeDoc || !activeDoc.content) return 0
    const contentObj = activeDoc.content
    
    if (contentObj.type === 'text') {
      if (typeof contentObj.content !== 'string') return 0
      return contentObj.content.trim().split(/\s+/).filter(Boolean).length
    }
    
    if (contentObj.type === 'markdown') {
      const source = contentObj.content?.source
      if (typeof source !== 'string') return 0
      return source.trim().split(/\s+/).filter(Boolean).length
    }
    
    if (contentObj.type === 'word') {
      const data = contentObj.content
      if (!data) return 0
      
      // If mock word content format: { title, paragraphs }
      if (Array.isArray(data.paragraphs)) {
        const text = [data.title || '', ...data.paragraphs].join(' ')
        return text.trim().split(/\s+/).filter(Boolean).length
      }
      
      // If Tiptap JSON format
      const countTiptapWords = (node: any): number => {
        if (!node) return 0
        if (node.type === 'text' && typeof node.text === 'string') {
          return node.text.trim().split(/\s+/).filter(Boolean).length
        }
        let total = 0
        if (Array.isArray(node.content)) {
          for (const child of node.content) {
            total += countTiptapWords(child)
          }
        }
        return total
      }
      return countTiptapWords(data)
    }
    
    if (contentObj.type === 'excel') {
      const data = contentObj.content
      if (!data) return 0
      let total = 0
      if (Array.isArray(data.headers)) {
        for (const h of data.headers) {
          total += String(h).trim().split(/\s+/).filter(Boolean).length
        }
      }
      if (Array.isArray(data.rows)) {
        for (const row of data.rows) {
          if (Array.isArray(row)) {
            for (const cell of row) {
              if (cell) {
                total += String(cell).trim().split(/\s+/).filter(Boolean).length
              }
            }
          }
        }
      }
      return total
    }
    
    return 0
  }, [activeDoc])

  // Save activeFileId to localStorage
  useEffect(() => {
    if (activeFileId) {
      try {
        localStorage.setItem('nodepad-active-file', activeFileId)
      } catch (e) { /* */ }
    }
  }, [activeFileId])

  // 获取文件树数据
  const fetchTree = useCallback(async (shouldSelectFirst = false) => {
    try {
      const res = await fetch('/api/files')
      if (res.ok) {
        const data = await res.json()
        const collapsedFolders = new Set(readLocalJson<string[]>(COLLAPSED_FOLDERS_KEY, []))
        const preferredTree = applyTreePreferences(data, collapsedFolders)
        setTree(preferredTree)
        
        // Try to retrieve last active file from localStorage to preserve state across views/refreshes
        let savedActiveId: string | null = null
        try {
          savedActiveId = localStorage.getItem('nodepad-active-file')
        } catch (e) { /* */ }

        const nodeExists = savedActiveId ? findNodeById(preferredTree, savedActiveId) : null
        const targetId = nodeExists ? savedActiveId : null

        if (targetId) {
          setActiveFileId(targetId)
          setSelectedNodeId(targetId)
        } else if (preferredTree.length > 0 && (shouldSelectFirst || !activeFileId)) {
          const findFirstFile = (nodes: FileNode[]): string | null => {
            for (const node of nodes) {
              if (node.type === 'file') return node.id
              if (node.children) {
                const id = findFirstFile(node.children)
                if (id) return id
              }
            }
            return null
          }
          const firstId = findFirstFile(preferredTree)
          if (firstId) {
            setActiveFileId(firstId)
            setSelectedNodeId(firstId)
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch tree", err)
      showToast("Failed to load workspace", "error")
    } finally {
      setIsTreeLoading(false)
    }
  }, [activeFileId])

  const hasFetchedRef = useRef(false)

  // 初始加载文件树，并在 Clerk 登录状态加载完成且已登录时触发/重试 (只执行一次)
  useEffect(() => {
    if (isUserLoaded && isSignedIn && !hasFetchedRef.current) {
      hasFetchedRef.current = true
      fetchTree(true)
    }
  }, [isUserLoaded, isSignedIn, fetchTree])

  // 同步当前激活文件到选择状态
  useEffect(() => {
    if (activeFileId) {
      setSelectedNodeId(activeFileId)
    }
  }, [activeFileId])

  // 获取特定文档详情内容
  useEffect(() => {
    if (!activeFileId) {
      setActiveDoc(null)
      return
    }

    const fetchDoc = async () => {
      setIsDocLoading(true)
      try {
        const res = await fetch(`/api/files/${activeFileId}`)
        if (res.ok) {
          const data = await res.json()
          setActiveDoc(data)
        }
      } catch (err) {
        console.error("Failed to fetch doc content", err)
        showToast("Failed to load document", "error")
      } finally {
        setIsDocLoading(false)
      }
    }
    fetchDoc()
  }, [activeFileId])

  // 保存文件内容
  const handleSave = useCallback(async (newContent: any) => {
    if (!activeFileId) return
    setSaveStatus('saving')
    try {
      const contentJson = typeof newContent === 'string' ? newContent : JSON.stringify(newContent)
      const res = await fetch(`/api/files/${activeFileId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentJson })
      })
      if (res.ok) {
        setSaveStatus('saved')
        setTimeout(() => setSaveStatus('synced'), 1500)
        
        // 增量更新本地 activeDoc 缓存，防止切文件导致旧状态重置
        setActiveDoc(prev => {
          if (!prev) return null
          const updatedContent = { ...prev.content }
          if (updatedContent.type === 'text') {
            updatedContent.content = newContent
          } else if (updatedContent.type === 'markdown') {
            updatedContent.content = { source: newContent }
          } else if (updatedContent.type === 'word' || updatedContent.type === 'excel') {
            updatedContent.content = newContent
          }
          return {
            ...prev,
            content: updatedContent
          }
        })
      } else {
        setSaveStatus('synced')
        showToast("Failed to save changes", "error")
      }
    } catch (err) {
      console.error("Save error", err)
      setSaveStatus('synced')
      showToast("Failed to save changes", "error")
    }
  }, [activeFileId])

  // Keyboard shortcuts (Cmd+K)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [])

  // Derived state
  const activeNode = useMemo(() => activeDoc?.node || null, [activeDoc])
  const breadcrumbs = useMemo(() => (activeFileId ? getBreadcrumbs(tree, activeFileId) : []), [tree, activeFileId])
  const breadcrumbIds = useMemo(() => (activeFileId ? getBreadcrumbNodeIds(tree, activeFileId) : []), [tree, activeFileId])

  // Toggle folder expanded in local UI tree state
  const handleToggleFolder = useCallback((nodeId: string) => {
    setTree((prev) => {
      const clone = structuredClone(prev)
      let nextExpanded: boolean | null = null
      function toggle(nodes: FileNode[]): boolean {
        for (const node of nodes) {
          if (node.id === nodeId) {
            node.expanded = !node.expanded
            nextExpanded = !!node.expanded
            return true
          }
          if (node.children && toggle(node.children)) return true
        }
        return false
      }
      toggle(clone)
      if (nextExpanded !== null) {
        const collapsed = new Set(readLocalJson<string[]>(COLLAPSED_FOLDERS_KEY, []))
        if (nextExpanded) {
          collapsed.delete(nodeId)
        } else {
          collapsed.add(nodeId)
        }
        writeLocalJson(COLLAPSED_FOLDERS_KEY, Array.from(collapsed))
      }
      return clone
    })
  }, [])

  // Select file/folder
  const handleSelectFile = useCallback((node: FileNode) => {
    setSelectedNodeId(node.id)
    if (node.type === 'file') {
      setActiveFileId(node.id)
    }
  }, [])

  // CREATE
  const handleCreate = useCallback(async (name: string, fileType?: FileType) => {
    const parentId = createDialog.parentId
    const type = createDialog.type
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, type, fileType, parentId })
      })
      if (res.ok) {
        const newNode = await res.json()
        await fetchTree()
        setCreateDialog({ open: false, parentId: null, type: 'file' })
        showToast(t('toast.created'), 'success')
        if (type === 'file') {
          setActiveFileId(newNode.id)
        }
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to create item", 'error')
    }
  }, [createDialog.parentId, createDialog.type, fetchTree, t])

  // RENAME
  const handleRename = useCallback(async (nodeId: string, newName: string) => {
    try {
      const res = await fetch(`/api/files/${nodeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName })
      })
      if (res.ok) {
        await fetchTree()
        if (activeFileId === nodeId) {
          setActiveDoc(prev => prev ? { ...prev, node: { ...prev.node, name: newName } } : null)
        }
        showToast(t('toast.renamed'), 'success')
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to rename", 'error')
    }
  }, [activeFileId, fetchTree, t])

  // DELETE
  const handleDeleteConfirm = useCallback(async () => {
    const nodeId = deleteTarget.nodeId
    if (!nodeId) return
    try {
      const res = await fetch(`/api/files/${nodeId}`, {
        method: 'DELETE'
      })
      if (res.ok) {
        await fetchTree()
        setDeleteTarget({ open: false, nodeId: null, nodeName: '' })
        showToast(t('toast.deleted'), 'success')
        if (activeFileId === nodeId) {
          setActiveFileId('')
        }
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to delete", 'error')
    }
  }, [deleteTarget.nodeId, activeFileId, fetchTree, t])

  const handleDelete = useCallback((nodeId: string) => {
    const node = findNodeById(tree, nodeId)
    setDeleteTarget({ open: true, nodeId, nodeName: node?.name ?? '' })
  }, [tree])

  // DUPLICATE
  const handleDuplicate = useCallback(async (nodeId: string) => {
    try {
      const res = await fetch(`/api/files/${nodeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'duplicate' })
      })
      if (res.ok) {
        await fetchTree()
        showToast(t('toast.duplicated'), 'success')
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to duplicate", 'error')
    }
  }, [fetchTree, t])

  // EXPORT
  const handleExport = useCallback((nodeId: string) => {
    const node = findNodeById(tree, nodeId)
    const ext = node?.fileType === 'excel' ? 'csv' : node?.fileType === 'markdown' ? 'md' : 'docx'
    showToast(`${t('toast.exportStarted')} (${node?.name}.${ext})`, 'success')
  }, [tree, t])

  // MOVE
  const handleMove = useCallback(async (targetFolderId: string | null) => {
    const nodeId = moveNodeId
    if (!nodeId) return
    try {
      const res = await fetch(`/api/files/${nodeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: targetFolderId })
      })
      if (res.ok) {
        await fetchTree()
        setMoveNodeId(null)
        showToast(t('toast.moved'), 'success')
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to move item", 'error')
    }
  }, [moveNodeId, fetchTree, t])

  // BREADCRUMB click
  const handleBreadcrumbClick = useCallback((index: number) => {
    const targetId = breadcrumbIds[index]
    if (targetId && targetId !== activeFileId) {
      const targetNode = findNodeById(tree, targetId)
      if (targetNode?.type === 'file') {
        setActiveFileId(targetId)
      } else {
        // Expand the clicked folder in UI
        setTree((prev) => {
          const clone = structuredClone(prev)
          const expandedIds: string[] = []
          function expand(nodes: FileNode[]): boolean {
            for (const node of nodes) {
              if (node.id === targetId) {
                node.expanded = true
                expandedIds.push(node.id)
                return true
              }
              if (node.children && expand(node.children)) {
                node.expanded = true
                expandedIds.push(node.id)
                return true
              }
            }
            return false
          }
          expand(clone)
          if (expandedIds.length > 0) {
            const collapsed = new Set(readLocalJson<string[]>(COLLAPSED_FOLDERS_KEY, []))
            for (const id of expandedIds) collapsed.delete(id)
            writeLocalJson(COLLAPSED_FOLDERS_KEY, Array.from(collapsed))
          }
          return clone
        })
        
        // Find first file inside
        const firstFile = (nodes: FileNode[]): FileNode | null => {
          for (const n of nodes) {
            if (n.type === 'file') return n
            if (n.children) { const f = firstFile(n.children); if (f) return f }
          }
          return null
        }
        const file = targetNode?.children ? firstFile(targetNode.children) : null
        if (file) {
          setActiveFileId(file.id)
        }
      }
    }
  }, [breadcrumbIds, activeFileId, tree])

  // SHARE
  const handleShare = useCallback(() => setShareDialogOpen(true), [])

  // INFO
  const handleInfo = useCallback((nodeId: string) => setInfoNodeId(nodeId), [])

  // MOVE trigger
  const handleMoveTrigger = useCallback((nodeId: string) => setMoveNodeId(nodeId), [])

  const parentName = createDialog.parentId ? findNodeById(tree, createDialog.parentId)?.name : undefined
  const infoNode = infoNodeId ? findNodeById(tree, infoNodeId) : null

  // Drag move handler
  const handleDragMove = useCallback(async (nodeId: string, targetId: string | null, position: TreeDropPosition = 'inside') => {
    let targetFolderId = targetId
    if (targetId) {
      const targetNode = findNodeById(tree, targetId)
      if (position === 'inside') {
        targetFolderId = targetNode?.type === 'folder' ? targetId : findParentId(tree, targetId)
      } else {
        targetFolderId = findParentId(tree, targetId)
      }
    }

    const targetSiblings = getChildrenForParent(tree, targetFolderId)?.map((node) => node.id) ?? []
    const orderedTargetIds = moveIdInOrder(targetSiblings, nodeId, position === 'inside' ? null : targetId, position)
    const sortOrderUpdates = buildSortOrderUpdates(orderedTargetIds)
    
    try {
      const res = await fetch(`/api/files/${nodeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: targetFolderId, sortOrderUpdates })
      })
      if (res.ok) {
        await fetchTree()
        showToast(t('toast.moved'), 'success')
      }
    } catch (err) {
      console.error(err)
      showToast("Failed to drag and move", 'error')
    }
  }, [tree, fetchTree, t])

  const sidebarComponent = (
    <Sidebar
      tree={tree}
      activeFileId={activeFileId}
      selectedNodeId={selectedNodeId}
      onSelectFile={handleSelectFile}
      onToggleFolder={handleToggleFolder}
      onRename={handleRename}
      onDelete={handleDelete}
      onShare={handleShare}
      onDuplicate={handleDuplicate}
      onExport={handleExport}
      onMove={handleMoveTrigger}
      onInfo={handleInfo}
      onCreateClick={(parentId, type) => setCreateDialog({ open: true, parentId, type })}
      onDragMove={handleDragMove}
    />
  )

  const editorContent = isDocLoading ? (
    <div className="h-full flex items-center justify-center text-nd-text-tertiary">
      <div className="flex flex-col items-center gap-3">
        <div className="w-5 h-5 rounded-full border-2 border-nd-accent border-t-transparent animate-spin" />
        <p className="text-xs">{t('editor.loadingDocument')}</p>
      </div>
    </div>
  ) : activeDoc && activeNode?.fileType ? (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden h-full w-full">
      <DynamicEditor 
        fileType={activeNode.fileType} 
        content={activeDoc.content} 
        onSave={handleSave}
        documentId={activeNode.id}
        isCollaborative={true}
        onCollaboratorsChange={setActiveCollaborators}
        documentName={activeNode.name}
        ownerName={activeNode.ownerName}
        updatedAt={activeNode.updatedAt}
      />
    </div>
  ) : (
    <div className="h-full flex items-center justify-center text-nd-text-tertiary">
      <div className="text-center">
        <p className="text-body">{t('editor.selectFile')}</p>
      </div>
    </div>
  )

  return (
    <div className="h-screen flex flex-col bg-nd-bg">
      {/* Top bar */}
      <TopBar
        breadcrumbs={breadcrumbs}
        collaborators={activeCollaborators}
        onToggleSidebar={() => setMobileDrawerOpen(!mobileDrawerOpen)}
        currentFile={activeNode}
        locale={locale}
        dark={dark}
        theme={theme}
        onChangeLocale={onChangeLocale}
        onToggleDark={onToggleDark}
        onThemeChange={onThemeChange}
        onShare={handleShare}
        onSearch={() => setSearchOpen(true)}
        onZenMode={() => setZenMode(!zenMode)}
        onBreadcrumbClick={handleBreadcrumbClick}
        saveStatus={saveStatus}
        onRename={handleRename}
        zenMode={zenMode}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop sidebar */}
        {!zenMode && (
          <div className="hidden lg:flex w-[260px] shrink-0 sidebar-glass overflow-y-auto">
            {isTreeLoading ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-4 h-4 rounded-full border-2 border-nd-text-tertiary border-t-transparent animate-spin" />
              </div>
            ) : sidebarComponent}
          </div>
        )}

        {/* Main editor area */}
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-nd-bg">
          <ZenMode enabled={zenMode} onExit={() => setZenMode(false)}>
            {editorContent}
          </ZenMode>
        </main>
      </div>

      {/* Mobile drawer */}
      {!zenMode && (
        <MobileDrawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          tree={tree}
          activeFileId={activeFileId}
          selectedNodeId={selectedNodeId}
          onSelectFile={handleSelectFile}
          onToggleFolder={handleToggleFolder}
          onRename={handleRename}
          onDelete={handleDelete}
          onShare={handleShare}
          onCreateClick={(parentId, type) => setCreateDialog({ open: true, parentId, type })}
        />
      )}

      {/* Dialogs */}
      <CreateDialog open={createDialog.open} type={createDialog.type} parentName={parentName} onClose={() => setCreateDialog({ open: false, parentId: null, type: 'file' })} onCreate={handleCreate} />
      <ConfirmDialog open={deleteTarget.open} title={t('confirm.deleteTitle')} message={t('confirm.deleteMessage', { name: deleteTarget.nodeName })} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget({ open: false, nodeId: null, nodeName: '' })} />
      <ShareDialog open={shareDialogOpen} documentId={activeFileId} onClose={() => setShareDialogOpen(false)} onPreviewShare={(permission) => { setShareDialogOpen(false); if (activeDoc && activeNode?.fileType) { onPreviewShare({ fileName: activeNode.name, fileType: activeNode.fileType, content: activeDoc.content, permission }) } }} />
      <SearchPalette 
        open={searchOpen} 
        onClose={() => setSearchOpen(false)} 
        tree={tree} 
        onSelectFile={handleSelectFile} 
        onToggleDark={onToggleDark}
        onToggleLocale={handleToggleLocale}
        onThemeChange={onThemeChange}
        onZenMode={() => setZenMode(prev => !prev)}
        onCreateFile={() => setCreateDialog({ open: true, parentId: null, type: 'file' })}
        onExport={() => activeFileId && handleExport(activeFileId)}
      />
      <NoteInfoPanel open={!!infoNodeId} node={infoNode} onClose={() => setInfoNodeId(null)} wordCount={infoNodeId === activeFileId ? activeDocWordCount : undefined} />
      <MoveToDialog open={!!moveNodeId} tree={tree} currentNodeId={moveNodeId ?? ''} onClose={() => setMoveNodeId(null)} onMove={handleMove} />
      <ToastContainer />
    </div>
  )
}
