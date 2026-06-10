import { useState, useEffect, useRef, useMemo } from 'react'
import { Search, CornerDownLeft } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'
import type { FileNode } from '../../types'
import {
  WordIcon,
  ExcelIcon,
  MarkdownIcon,
  TextIcon,
  FolderIcon,
  TerminalIcon,
} from './FileIcons'

interface SearchPaletteProps {
  open: boolean
  onClose: () => void
  tree: FileNode[]
  onSelectFile: (node: FileNode) => void
  onToggleDark?: () => void
  onToggleLocale?: () => void
  onThemeChange?: (theme: 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight') => void
  onZenMode?: () => void
  onCreateFile?: () => void
  onExport?: () => void
}

interface SearchResult {
  node: any // Can be FileNode or CommandNode
  path: string
  isCommand: boolean
  action?: () => void
}

function flattenTree(nodes: FileNode[], parentPath = ''): SearchResult[] {
  const results: SearchResult[] = []
  for (const node of nodes) {
    const path = parentPath ? `${parentPath} / ${node.name}` : node.name
    results.push({ node, path, isCommand: false })
    if (node.children) {
      results.push(...flattenTree(node.children, path))
    }
  }
  return results
}

function FileIcon({ fileType, isCommand }: { fileType?: string; isCommand: boolean }) {
  if (isCommand) {
    return <TerminalIcon />
  }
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
      return <FolderIcon expanded={false} />
  }
}

export default function SearchPalette({ 
  open, onClose, tree, onSelectFile,
  onToggleDark, onToggleLocale, onThemeChange, onZenMode, onCreateFile, onExport
}: SearchPaletteProps) {
  const { t } = useT()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const allItems = useMemo(() => flattenTree(tree), [tree])

  // Custom action commands
  const commandItems = useMemo(() => [
    { id: 'cmd-dark', name: 'Toggle Dark Mode / 切换深色模式', isCommand: true, action: onToggleDark },
    { id: 'cmd-locale', name: 'Switch Language / 切换语言 (ZH/EN)', isCommand: true, action: onToggleLocale },
    { id: 'cmd-zen', name: 'Toggle Zen Mode / 切换禅模式', isCommand: true, action: onZenMode },
    { id: 'cmd-new', name: 'Create New File / 新建笔记', isCommand: true, action: onCreateFile },
    { id: 'cmd-export', name: 'Export Current File / 导出当前文档', isCommand: true, action: onExport },
    { id: 'cmd-theme-iris', name: 'Set Color Theme: Iris / 切换到紫色主题', isCommand: true, action: () => onThemeChange?.('iris') },
    { id: 'cmd-theme-emerald', name: 'Set Color Theme: Emerald / 切换到绿色主题', isCommand: true, action: () => onThemeChange?.('emerald') },
    { id: 'cmd-theme-amber', name: 'Set Color Theme: Amber / 切换到金色主题', isCommand: true, action: () => onThemeChange?.('amber') },
    { id: 'cmd-theme-crimson', name: 'Set Color Theme: Crimson / 切换到红色主题', isCommand: true, action: () => onThemeChange?.('crimson') },
    { id: 'cmd-theme-midnight', name: 'Set Color Theme: Midnight / 切换到黑色主题', isCommand: true, action: () => onThemeChange?.('midnight') },
  ], [onToggleDark, onToggleLocale, onZenMode, onCreateFile, onExport, onThemeChange])

  const results = useMemo(() => {
    const isCmdQuery = query.startsWith('>')
    const q = isCmdQuery ? query.slice(1).trim().toLowerCase() : query.toLowerCase()

    if (isCmdQuery) {
      const matchedCmds = commandItems.filter(item => item.name.toLowerCase().includes(q))
      return matchedCmds.map(cmd => ({
        node: cmd,
        path: 'System Commands',
        isCommand: true,
        action: cmd.action
      }))
    }

    if (!q) {
      // Default: show a mix of recent files and top commands
      const defaultFiles = allItems.filter(item => item.node.type === 'file').slice(0, 7)
      const defaultCmds = commandItems.slice(0, 5).map(cmd => ({
        node: cmd,
        path: 'System Commands',
        isCommand: true,
        action: cmd.action
      }))
      return [...defaultFiles, ...defaultCmds]
    }

    // Filter files
    const fileMatches = allItems.filter(
      (item) =>
        item.node.name.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q),
    )

    // Filter commands
    const cmdMatches = commandItems.filter(item => item.name.toLowerCase().includes(q)).map(cmd => ({
      node: cmd,
      path: 'System Commands',
      isCommand: true,
      action: cmd.action
    }))

    return [...fileMatches, ...cmdMatches].slice(0, 12)
  }, [allItems, commandItems, query])

  // Reset on open
  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (!open) return

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.max(prev - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const selected = results[selectedIndex]
        if (selected) {
          if (selected.isCommand) {
            selected.action?.()
          } else {
            onSelectFile(selected.node)
          }
          onClose()
        }
      }
    }

    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, results, selectedIndex, onSelectFile, onClose])

  // Global Cmd+K shortcut
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (open) {
          onClose()
        }
      }
    }
    document.addEventListener('keydown', handleGlobalKey)
    return () => document.removeEventListener('keydown', handleGlobalKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[15vh] p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/10 dark:bg-black/35 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
      />

      {/* Palette */}
      <div
        className="
          relative z-10 w-full max-w-[540px]
          bg-nd-surface
          border border-nd-border
          rounded-xl shadow-nd-xl
          animate-[scaleIn_150ms_ease-out]
          overflow-hidden
        "
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 h-13 border-b border-nd-border">
          <Search size={16} className="text-nd-text-tertiary shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            placeholder="Type files to search, or '>' for system commands..."
            className="
              flex-1 bg-transparent outline-none
              text-[15px] text-nd-text-primary
              placeholder:text-nd-text-tertiary
            "
          />
          <div className="hidden sm:flex items-center gap-1">
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-nd-hover text-nd-text-tertiary border border-nd-border/50 font-medium">
              &gt; for commands
            </kbd>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-nd-hover text-nd-text-tertiary border border-nd-border/50 font-medium">
              esc
            </kbd>
          </div>
        </div>

        {/* Results */}
        <div className="max-h-[350px] overflow-y-auto py-1">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-[14px] text-nd-text-tertiary">
                {t('search.noResults')}
              </p>
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.node.id}
                onClick={() => {
                  if (item.isCommand) {
                    item.action?.()
                  } else {
                    onSelectFile(item.node)
                  }
                  onClose()
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-2.5 text-left
                  transition-colors duration-100
                  ${idx === selectedIndex
                    ? 'bg-nd-hover text-nd-text-primary'
                    : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover/50'}
                `}
              >
                <FileIcon fileType={item.node.fileType} isCommand={item.isCommand} />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-medium truncate">
                    {item.node.name}
                  </p>
                  <p className="text-[11px] text-nd-text-tertiary truncate">
                    {item.path}
                  </p>
                </div>
                {idx === selectedIndex && (
                  <CornerDownLeft size={13} className="text-nd-text-tertiary shrink-0" />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
