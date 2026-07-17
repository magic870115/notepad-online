"use client"

import { useState } from 'react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { X, GripVertical, Trash2, Plus, Settings2 } from 'lucide-react'
import { useSchedule } from './ScheduleContext'
import { createCategory, updateCategory, deleteCategory, reorderCategories, type CategoryDTO } from './api'

const PALETTE = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#0ea5e9', '#ec4899', '#8b5cf6', '#14b8a6']

function toDateInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

type SettingsPatch = { parentId?: string | null; activeStart?: string | null; activeEnd?: string | null; cadence?: 'week' | 'month' | null }

export default function CategoryManager({ onClose }: { onClose: () => void }) {
  const { categories, reloadCategories } = useSchedule()
  const [items, setItems] = useState<CategoryDTO[]>(categories)
  const [newName, setNewName] = useState('')
  const [newParent, setNewParent] = useState<string | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const onDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((c) => c.id === active.id)
    const newIndex = items.findIndex((c) => c.id === over.id)
    const next = arrayMove(items, oldIndex, newIndex)
    setItems(next)
    await reorderCategories(next.map((c) => c.id))
    await reloadCategories()
  }

  const add = async () => {
    if (!newName.trim()) return
    const color = PALETTE[items.length % PALETTE.length]
    const created = await createCategory({ name: newName.trim(), color, parentId: newParent })
    setItems((prev) => [...prev, created])
    setNewName('')
    await reloadCategories()
  }

  const rename = async (id: string, name: string) => {
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)))
    await updateCategory(id, { name })
    await reloadCategories()
  }

  const recolor = async (id: string, color: string) => {
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, color } : c)))
    await updateCategory(id, { color })
    await reloadCategories()
  }

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((c) => c.id !== id))
    await deleteCategory(id)
    await reloadCategories()
  }

  const addChild = async (parentId: string) => {
    const color = PALETTE[items.length % PALETTE.length]
    const created = await createCategory({ name: '新子分类', color, parentId })
    setItems((prev) => [...prev, created])
    await reloadCategories()
  }

  const settings = async (id: string, patch: SettingsPatch) => {
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch, activeStart: patch.activeStart !== undefined ? patch.activeStart : c.activeStart, activeEnd: patch.activeEnd !== undefined ? patch.activeEnd : c.activeEnd } : c)))
    await updateCategory(id, patch)
    await reloadCategories()
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[80vh] w-full max-w-sm flex-col rounded-xl border border-nd-border bg-nd-surface shadow-nd-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-nd-border px-4 py-3">
          <h3 className="text-sm font-semibold text-nd-text-primary">分类管理</h3>
          <button onClick={onClose} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:bg-nd-hover"><X size={15} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-nd-text-tertiary">还没有分类,在下面新建</p>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                <div className="flex flex-col gap-1.5">
                  {items.map((c) => (
                    <CategoryRow key={c.id} category={c} all={items} onRename={rename} onRecolor={recolor} onRemove={remove} onSettings={settings} onAddChild={addChild} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>

        <div className="flex items-center gap-1 border-t border-nd-border p-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="新建分类名称"
            className="min-w-0 flex-1 rounded-lg border border-nd-border bg-nd-bg px-3 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
          />
          <select
            value={newParent ?? ''}
            onChange={(e) => setNewParent(e.target.value || null)}
            className="w-24 shrink-0 rounded-lg border border-nd-border bg-nd-bg px-1 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
            title="父分类"
          >
            <option value="">顶层</option>
            {items.filter((c) => !c.parentId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={add} className="flex h-8 items-center gap-1 rounded-lg bg-nd-accent px-3 text-xs font-medium text-white hover:bg-nd-accent-hover"><Plus size={14} />添加</button>
        </div>
      </div>
    </div>
  )
}

function CategoryRow({ category, all, onRename, onRecolor, onRemove, onSettings, onAddChild }: { category: CategoryDTO; all: CategoryDTO[]; onRename: (id: string, name: string) => void; onRecolor: (id: string, color: string) => void; onRemove: (id: string) => void; onSettings: (id: string, patch: SettingsPatch) => void; onAddChild: (parentId: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: category.id })
  const [name, setName] = useState(category.name)
  const [showColors, setShowColors] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }
  // 备选父分类:排除自己和自己的直接子(简单防环)
  const parentOptions = all.filter((c) => c.id !== category.id && c.parentId !== category.id)

  return (
    <div ref={setNodeRef} style={{ ...style, marginLeft: category.parentId ? 16 : 0 }} className="rounded-lg border border-nd-border bg-nd-bg">
      <div className="flex items-center gap-1.5 px-2 py-1.5">
        <button {...attributes} {...listeners} className="shrink-0 cursor-grab text-nd-text-tertiary active:cursor-grabbing" aria-label="拖动排序"><GripVertical size={14} /></button>
        <div className="relative shrink-0">
          <button onClick={() => setShowColors((s) => !s)} className="h-4 w-4 rounded-full" style={{ backgroundColor: category.color }} aria-label="换颜色" />
          {showColors && (
            <div className="absolute left-0 top-6 z-10 flex w-40 flex-wrap gap-1.5 rounded-lg border border-nd-border bg-nd-surface p-2 shadow-nd-lg">
              {PALETTE.map((c) => (
                <button key={c} onClick={() => { onRecolor(category.id, c); setShowColors(false) }} className="h-5 w-5 rounded-full hover:scale-110" style={{ backgroundColor: c }} />
              ))}
            </div>
          )}
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => { if (name.trim() && name.trim() !== category.name) onRename(category.id, name.trim()) }}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
          className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-xs text-nd-text-primary outline-none focus:bg-nd-hover"
        />
        {category.cadence && <span className="shrink-0 rounded bg-nd-hover px-1 text-[10px] text-nd-text-tertiary">{category.cadence === 'week' ? '周' : '月'}</span>}
        {!category.parentId && <button onClick={() => onAddChild(category.id)} className="shrink-0 text-nd-text-tertiary hover:text-nd-accent" title="添加子分类"><Plus size={14} /></button>}
        <button onClick={() => setShowSettings((s) => !s)} className={`shrink-0 ${showSettings ? 'text-nd-accent' : 'text-nd-text-tertiary hover:text-nd-accent'}`} aria-label="设置"><Settings2 size={13} /></button>
        <button onClick={() => onRemove(category.id)} className="shrink-0 text-nd-text-tertiary hover:text-red-500" aria-label="删除"><Trash2 size={13} /></button>
      </div>

      {showSettings && (
        <div className="flex flex-col gap-1.5 border-t border-nd-border-light px-2 py-2 text-[11px] text-nd-text-secondary">
          <label className="flex items-center gap-1">父分类
            <select value={category.parentId ?? ''} onChange={(e) => onSettings(category.id, { parentId: e.target.value || null })} className="flex-1 rounded border border-nd-border bg-nd-surface px-1 py-0.5 outline-none focus:border-nd-accent">
              <option value="">无(顶层)</option>
              {parentOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-1">周期
            <select value={category.cadence ?? ''} onChange={(e) => onSettings(category.id, { cadence: (e.target.value || null) as 'week' | 'month' | null })} className="flex-1 rounded border border-nd-border bg-nd-surface px-1 py-0.5 outline-none focus:border-nd-accent">
              <option value="">无</option>
              <option value="week">周</option>
              <option value="month">月</option>
            </select>
          </label>
          <div className="flex items-center gap-1">有效期
            <input type="date" value={toDateInput(category.activeStart)} onChange={(e) => onSettings(category.id, { activeStart: e.target.value || null })} className="min-w-0 flex-1 rounded border border-nd-border bg-nd-surface px-1 py-0.5 outline-none focus:border-nd-accent" />
            <span>–</span>
            <input type="date" value={toDateInput(category.activeEnd)} onChange={(e) => onSettings(category.id, { activeEnd: e.target.value || null })} className="min-w-0 flex-1 rounded border border-nd-border bg-nd-surface px-1 py-0.5 outline-none focus:border-nd-accent" />
          </div>
        </div>
      )}
    </div>
  )
}
