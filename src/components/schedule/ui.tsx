"use client"

import { useState } from 'react'
import { X } from 'lucide-react'
import { useSchedule } from './ScheduleContext'
import { createCategory, type CategoryDTO } from './api'

const NEW_VALUE = '__new__'
const PALETTE = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#0ea5e9', '#ec4899', '#8b5cf6', '#14b8a6']

/** 分类小圆点 + 名称 */
export function CategoryBadge({ categoryId }: { categoryId: string | null }) {
  const { categoryMap } = useSchedule()
  if (!categoryId || !categoryMap[categoryId]) return null
  const c = categoryMap[categoryId]
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-nd-text-tertiary">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
      {c.name}
    </span>
  )
}

/** 新建分类弹框 */
export function AddCategoryDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (c: CategoryDTO) => void }) {
  const { categories, reloadCategories } = useSchedule()
  const [name, setName] = useState('')
  const [color, setColor] = useState(PALETTE[categories.length % PALETTE.length])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!name.trim()) return setError('请输入分类名称')
    setBusy(true)
    try {
      const created = await createCategory({ name: name.trim(), color })
      await reloadCategories()
      onCreated(created)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-xs rounded-xl border border-nd-border bg-nd-surface p-4 shadow-nd-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-nd-text-primary">新建分类</h3>
          <button onClick={onClose} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:bg-nd-hover"><X size={15} /></button>
        </div>
        <input
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') onClose() }}
          placeholder="分类名称,如「工作」"
          className="mb-3 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
        />
        <div className="mb-3 flex flex-wrap gap-2">
          {PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full transition-transform ${color === c ? 'ring-2 ring-nd-accent ring-offset-2 ring-offset-nd-surface' : 'hover:scale-110'}`}
              style={{ backgroundColor: c }}
              aria-label={`颜色 ${c}`}
            />
          ))}
        </div>
        {error && <p className="mb-2 text-xs text-red-500">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs text-nd-text-secondary hover:bg-nd-hover">取消</button>
          <button onClick={submit} disabled={busy} className="rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover disabled:opacity-50">创建</button>
        </div>
      </div>
    </div>
  )
}

/** 分类下拉选择器(选择「+新建」时弹出对话框) */
export function CategorySelect({
  value,
  onChange,
  allowEmpty = true,
  className = '',
}: {
  value: string | null
  onChange: (v: string | null) => void
  allowEmpty?: boolean
  className?: string
}) {
  const { categories } = useSchedule()
  const [showDialog, setShowDialog] = useState(false)

  return (
    <>
      <select
        value={value ?? ''}
        onChange={(e) => {
          if (e.target.value === NEW_VALUE) setShowDialog(true)
          else onChange(e.target.value || null)
        }}
        className={`rounded-lg border border-nd-border bg-nd-surface px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent ${className}`}
      >
        {allowEmpty && <option value="">无分类</option>}
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
        <option value={NEW_VALUE}>+ 新建分类…</option>
      </select>
      {showDialog && <AddCategoryDialog onClose={() => setShowDialog(false)} onCreated={(c) => onChange(c.id)} />}
    </>
  )
}

export function categoryColor(categoryId: string | null, map: Record<string, { color: string }>): string {
  if (categoryId && map[categoryId]) return map[categoryId].color
  return 'var(--color-accent)'
}
