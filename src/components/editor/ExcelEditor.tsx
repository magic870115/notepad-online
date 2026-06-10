import { useState, useEffect, useRef } from 'react'
import type { SpreadsheetData } from '../../types'
import { Plus, Trash, Download, FileSpreadsheet, Keyboard } from 'lucide-react'
import { showToast } from '../ui/Toast'
import { useT } from '../../i18n/LocaleContext'

interface ExcelEditorProps {
  content: SpreadsheetData
  onSave?: (content: any) => void
  readOnly?: boolean
}

export default function ExcelEditor({ content, onSave, readOnly }: ExcelEditorProps) {
  const { t } = useT()
  const [widthMode, setWidthMode] = useState<'standard' | 'wide' | 'full'>('wide')

  // Track headers and rows in state for dynamic editing and updates
  const [headers, setHeaders] = useState<string[]>(() => [...content.headers])
  const [rows, setRows] = useState<any[][]>(() => content.rows.map(row => [...row]))

  // Debounced auto-save hook
  useEffect(() => {
    if (!onSave) return
    const isHeadersSame = headers.length === content.headers.length && headers.every((h, i) => h === content.headers[i])
    const isRowsSame = rows.length === content.rows.length && rows.every((row, rIdx) => 
      row.length === content.rows[rIdx].length && row.every((cell, cIdx) => cell === content.rows[rIdx][cIdx])
    )
    if (isHeadersSame && isRowsSame) return

    const timer = setTimeout(() => {
      onSave({ headers, rows })
    }, 2000)

    return () => clearTimeout(timer)
  }, [headers, rows, content, onSave])

  const dataRef = useRef({ headers, rows })
  useEffect(() => {
    dataRef.current = { headers, rows }
  }, [headers, rows])

  // Ctrl+S / Cmd+S keydown listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 's' || e.code === 'KeyS')) {
        e.preventDefault()
        if (onSave) {
          onSave(dataRef.current)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onSave])

  // Selection and editing state
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null)
  const [editingCell, setEditingCell] = useState<{ r: number; c: number } | null>(null)
  const [editValue, setEditValue] = useState<string>('')

  // Refs for auto-focusing inputs
  const editInputRef = useRef<HTMLInputElement>(null)
  const formulaInputRef = useRef<HTMLInputElement>(null)

  // Synchronize state when the active document content changes
  useEffect(() => {
    setHeaders([...content.headers])
    setRows(content.rows.map(row => [...row]))
    setSelectedCell(null)
    setEditingCell(null)
  }, [content])

  // Focus input when editing starts
  useEffect(() => {
    if (editingCell && editInputRef.current) {
      editInputRef.current.focus()
      editInputRef.current.select()
    }
  }, [editingCell])

  // Cell helper coordinate names (e.g. A1, B3)
  const getCellLabel = (r: number, c: number) => {
    const colName = String.fromCharCode(65 + (c % 26))
    return `${colName}${r + 1}`
  }

  // Row and Column operations
  const handleAddRow = () => {
    if (readOnly) return
    const newRow = Array(headers.length).fill('')
    const insertIdx = selectedCell ? selectedCell.r + 1 : rows.length
    setRows(prev => {
      const next = [...prev]
      next.splice(insertIdx, 0, newRow)
      return next
    })
    setSelectedCell({ r: insertIdx, c: selectedCell ? selectedCell.c : 0 })
    showToast(t('excel.toast.rowInserted'), 'success')
  }

  const handleDeleteRow = () => {
    if (readOnly) return
    if (rows.length <= 1) {
      showToast(t('excel.toast.cantDeleteLast'), 'error')
      return
    }
    const deleteIdx = selectedCell ? selectedCell.r : rows.length - 1
    setRows(prev => prev.filter((_, i) => i !== deleteIdx))
    setEditingCell(null)
    setSelectedCell(null)
    showToast(t('excel.toast.rowDeleted'), 'success')
  }

  const handleAddColumn = () => {
    if (readOnly) return
    const newColName = t('excel.defaultColumnName', { index: String(headers.length + 1) })
    const insertIdx = selectedCell ? selectedCell.c + 1 : headers.length
    setHeaders(prev => {
      const next = [...prev]
      next.splice(insertIdx, 0, newColName)
      return next
    })
    setRows(prev => prev.map(row => {
      const nextRow = [...row]
      nextRow.splice(insertIdx, 0, '')
      return nextRow
    }))
    setSelectedCell({ r: selectedCell ? selectedCell.r : 0, c: insertIdx })
    showToast(t('excel.toast.colInserted'), 'success')
  }

  const handleDeleteColumn = () => {
    if (readOnly) return
    if (headers.length <= 1) {
      showToast(t('excel.toast.cantDeleteLastCol'), 'error')
      return
    }
    const deleteIdx = selectedCell ? selectedCell.c : headers.length - 1
    setHeaders(prev => prev.filter((_, i) => i !== deleteIdx))
    setRows(prev => prev.map(row => row.filter((_, i) => i !== deleteIdx)))
    setEditingCell(null)
    setSelectedCell(null)
    showToast(t('excel.toast.colDeleted'), 'success')
  }

  // Handle cell value updates
  const updateCellValue = (r: number, c: number, value: string) => {
    setRows(prev => {
      const next = prev.map(row => [...row])
      if (next[r]) next[r][c] = value
      return next
    })
  }

  // Edit lifecycle committed
  const commitEdit = () => {
    if (editingCell) {
      updateCellValue(editingCell.r, editingCell.c, editValue)
      setEditingCell(null)
    }
  }

  // Keyboard navigation & controls inside the grid
  const handleKeyDown = (e: React.KeyboardEvent, r: number, c: number) => {
    if (readOnly) return
    if (editingCell) {
      if (e.key === 'Enter') {
        e.preventDefault()
        commitEdit()
        // Move selection down
        if (r + 1 < rows.length) {
          setSelectedCell({ r: r + 1, c })
        }
      } else if (e.key === 'Tab') {
        e.preventDefault()
        commitEdit()
        // Move selection right
        if (c + 1 < headers.length) {
          setSelectedCell({ r, c: c + 1 })
        }
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setEditingCell(null)
      }
      return
    }

    // Grid selection navigation
    let newR = r
    let newC = c
    let handled = false

    switch (e.key) {
      case 'ArrowUp':
        if (r > 0) { newR = r - 1; handled = true }
        break
      case 'ArrowDown':
        if (r < rows.length - 1) { newR = r + 1; handled = true }
        break
      case 'ArrowLeft':
        if (c > 0) { newC = c - 1; handled = true }
        break
      case 'ArrowRight':
        if (c < headers.length - 1) { newC = c + 1; handled = true }
        break
      case 'Enter':
      case 'F2':
        e.preventDefault()
        setEditingCell({ r, c })
        setEditValue(rows[r][c] || '')
        handled = true
        break
      case 'Backspace':
      case 'Delete':
        e.preventDefault()
        updateCellValue(r, c, '')
        handled = true
        break
      default:
        // Start typing directly on selected cell
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          setEditingCell({ r, c })
          setEditValue(e.key)
          handled = true
        }
        break
    }

    if (handled) {
      e.preventDefault()
      setSelectedCell({ r: newR, c: newC })
    }
  }

  // Export to CSV
  const handleExportCSV = () => {
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `${content.headers[0] || 'spreadsheet'}_export.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast(t('excel.toast.exported'), 'success')
  }

  // Selected cell value for formula bar input display
  const selectedValue = selectedCell ? rows[selectedCell.r]?.[selectedCell.c] || '' : ''

  return (
    <div className="flex-1 flex flex-col bg-nd-bg min-h-0 select-none">
      
      {/* 🛠️ Breathtaking Glassmorphic Grid Toolbar */}
      <div className="flex flex-nowrap overflow-x-auto whitespace-nowrap scrollbar-none items-center gap-3 px-4 py-2 border-b border-nd-border bg-nd-surface/80 backdrop-blur-md shrink-0">
        
        {/* Row controls */}
        {!readOnly && (
          <div className="flex items-center gap-1 bg-nd-hover/50 p-1 rounded-lg shrink-0">
            <button
              onClick={handleAddRow}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-nd-text-secondary hover:text-nd-accent hover:bg-nd-surface rounded-md transition-all duration-200"
              title={t('excel.row.insert')}
            >
              <Plus size={14} />
              <span>{t('excel.row')}</span>
            </button>
            <button
              onClick={handleDeleteRow}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-nd-text-secondary hover:text-red-500 hover:bg-nd-surface rounded-md transition-all duration-200"
              title={t('excel.row.delete')}
            >
              <Trash size={14} />
            </button>
          </div>
        )}

        {/* Column controls */}
        {!readOnly && (
          <div className="flex items-center gap-1 bg-nd-hover/50 p-1 rounded-lg shrink-0">
            <button
              onClick={handleAddColumn}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-nd-text-secondary hover:text-nd-accent hover:bg-nd-surface rounded-md transition-all duration-200"
              title={t('excel.col.insert')}
            >
              <Plus size={14} />
              <span>{t('excel.col')}</span>
            </button>
            <button
              onClick={handleDeleteColumn}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-nd-text-secondary hover:text-red-500 hover:bg-nd-surface rounded-md transition-all duration-200"
              title={t('excel.col.delete')}
            >
              <Trash size={14} />
            </button>
          </div>
        )}

        {/* Width Control Selector */}
        <div className="flex items-center bg-nd-hover/50 rounded-lg p-0.5 border border-nd-border/30 sm:ml-auto shrink-0">
          <button
            onClick={() => setWidthMode('standard')}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'standard' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
            title={t('word.width.standard')}
          >
            {t('word.width.standard')}
          </button>
          <button
            onClick={() => setWidthMode('wide')}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'wide' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
            title={t('word.width.wide')}
          >
            {t('word.width.wide')}
          </button>
          <button
            onClick={() => setWidthMode('full')}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-150 ${widthMode === 'full' ? 'text-nd-accent bg-nd-surface shadow-nd-sm font-semibold' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}
            title={t('word.width.full')}
          >
            {t('word.width.full')}
          </button>
        </div>

        {/* Utilities */}
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-white bg-nd-accent hover:bg-nd-accent-hover rounded-lg shadow-sm hover:translate-y-[-0.5px] transition-all duration-200 shrink-0"
        >
          <Download size={14} />
          <span>{t('excel.export')}</span>
        </button>
      </div>

      {/* 🧪 Super Premium Formula Bar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-nd-border bg-nd-surface/50 shrink-0">
        <div className="flex items-center justify-center h-7 w-12 bg-nd-accent/10 border border-nd-accent/20 rounded text-[12px] font-bold text-nd-accent">
          {selectedCell ? getCellLabel(selectedCell.r, selectedCell.c) : '--'}
        </div>
        <div className="text-[12px] font-medium text-nd-text-tertiary">fx</div>
        <input
          ref={formulaInputRef}
          type="text"
          value={selectedValue}
          onChange={(e) => {
            if (selectedCell) {
              updateCellValue(selectedCell.r, selectedCell.c, e.target.value)
            }
          }}
          disabled={!selectedCell || readOnly}
          placeholder={readOnly ? t('excel.formula.readonly') : selectedCell ? t('excel.formula.placeholder') : t('excel.formula.noSelection')}
          className="flex-1 h-7 px-3 text-[13px] bg-nd-bg border border-nd-border rounded-lg text-nd-text-primary focus:outline-none focus:border-nd-accent focus:ring-1 focus:ring-nd-accent disabled:opacity-50 transition-all duration-200"
        />
      </div>

      {/* 📊 The Spreadsheet Grid Grid */}
      <div className="flex-1 min-h-0 bg-nd-bg/40 relative p-0 sm:p-6 flex flex-col">
        <div className={`
          mx-auto w-full flex-1 flex flex-col min-h-0
          border-0 sm:border border-nd-border bg-nd-surface rounded-none sm:rounded-xl overflow-hidden shadow-none sm:shadow-nd-lg
          transition-all duration-300 ease-out
          ${widthMode === 'standard' ? 'max-w-[900px]' : widthMode === 'wide' ? 'max-w-[1250px] xl:max-w-[1450px]' : 'max-w-[95%]' }
        `}>
          <div className="flex-1 overflow-auto min-h-0">
            <table className="w-max min-w-full border-collapse table-fixed text-[13px]">
          
          {/* Header Row */}
          <thead className="sticky top-0 z-20">
            <tr>
              {/* Top-Left Corner cell */}
              <th className="w-12 h-8 bg-nd-surface border-r border-b border-nd-border text-center text-[10px] font-bold text-nd-text-tertiary sticky left-0 z-30">
                <FileSpreadsheet size={12} className="inline-block" />
              </th>
              {/* Dynamic Headers */}
              {headers.map((header, colIdx) => {
                const isColHeaderSelected = selectedCell?.c === colIdx
                return (
                  <th
                    key={colIdx}
                    className={`
                      px-4 h-8 border-r border-b border-nd-border text-left font-semibold text-[13px] transition-colors duration-150
                      ${isColHeaderSelected 
                        ? 'bg-nd-accent/10 text-nd-accent border-b-2 border-b-nd-accent' 
                        : 'bg-nd-surface text-nd-text-secondary hover:bg-nd-hover/80'
                      }
                    `}
                    style={{ width: '160px' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate">{header}</span>
                      <span className="text-[10px] text-nd-text-tertiary select-none font-mono">
                        {String.fromCharCode(65 + (colIdx % 26))}
                      </span>
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>

          {/* Table Data Rows */}
          <tbody>
            {rows.map((row, rowIdx) => {
              const isRowHeaderSelected = selectedCell?.r === rowIdx
              return (
                <tr key={rowIdx} className="hover:bg-nd-hover/20">
                  {/* Left-side Row Numbers */}
                  <td
                    className={`
                      h-8 text-center border-r border-b border-nd-border text-[11px] font-bold font-mono transition-colors duration-150 sticky left-0 z-10
                      ${isRowHeaderSelected 
                        ? 'bg-nd-accent/10 text-nd-accent border-r-2 border-r-nd-accent' 
                        : 'bg-nd-surface text-nd-text-tertiary hover:bg-nd-hover'
                      }
                    `}
                  >
                    {rowIdx + 1}
                  </td>

                  {/* Cell Blocks */}
                  {headers.map((_, colIdx) => {
                    const value = row[colIdx] || ''
                    const isSelected = selectedCell?.r === rowIdx && selectedCell?.c === colIdx
                    const isEditing = editingCell?.r === rowIdx && editingCell?.c === colIdx

                    return (
                      <td
                        key={colIdx}
                        tabIndex={0}
                        onClick={() => {
                          commitEdit()
                          setSelectedCell({ r: rowIdx, c: colIdx })
                        }}
                        onDoubleClick={() => {
                          if (readOnly) return
                          setEditingCell({ r: rowIdx, c: colIdx })
                          setEditValue(value)
                        }}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                        className={`
                          h-8 border-r border-b border-nd-border outline-none transition-all duration-150 relative cursor-cell
                          ${isSelected 
                            ? 'bg-nd-accent/5 ring-2 ring-inset ring-nd-accent z-10' 
                            : 'bg-transparent text-nd-text-primary'
                          }
                        `}
                      >
                        {isEditing ? (
                          <input
                            ref={editInputRef}
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={commitEdit}
                            className="absolute inset-0 w-full h-full px-3 text-[13px] bg-nd-surface border-none outline-none ring-2 ring-nd-accent font-medium text-nd-text-primary focus:ring-nd-accent shadow-nd-sm"
                          />
                        ) : (
                          <div className={`px-3 truncate select-none ${value === 'On Track' ? 'text-emerald-500 font-semibold' : value === 'At Risk' ? 'text-amber-500 font-semibold' : value === 'Behind' ? 'text-red-500 font-semibold' : ''}`}>
                            {value}
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
          </div>
        </div>
      </div>

      {/* 📊 Bottom StatusBar */}
      <div className="h-8 flex items-center gap-4 px-4 border-t border-nd-border bg-nd-surface shrink-0">
        <span className="flex items-center gap-1 text-caption text-nd-text-tertiary">
          <Keyboard size={12} />
          <span>{readOnly ? t('excel.status.readonly') : t('excel.status.edit')}</span>
        </span>
        <div className="w-px h-3 bg-nd-border shrink-0" />
        <span className="text-caption text-nd-text-tertiary">
          {rows.length} {t('excel.rows')} × {headers.length} {t('excel.columns')}
        </span>
      </div>
    </div>
  )
}
