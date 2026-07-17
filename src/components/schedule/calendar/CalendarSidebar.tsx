"use client"

import { useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { ListChecks, Clock, BellRing, LayoutTemplate, GripVertical, Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import {
  createTodo,
  createEvent,
  createReminder,
  createTemplate,
  updateTodo,
  updateEvent,
  updateTemplate,
  deleteTodo,
  deleteEvent,
  deleteReminder,
  deleteTemplate,
  type TodoDTO,
  type EventDTO,
  type ReminderDTO,
  type TemplateDTO,
} from '../api'
import type { DragData } from './dragTypes'
import { useSchedule } from '../ScheduleContext'
import { CategorySelect } from '../ui'
import ReminderEditDialog from '../reminder/ReminderEditDialog'
import { isValidCron } from '@/lib/schedule/cron'
import { format } from '@/lib/schedule/date'

type Tab = 'todo' | 'event' | 'reminder' | 'template'

const TABS: { key: Tab; label: string; icon: typeof ListChecks }[] = [
  { key: 'todo', label: '待办', icon: ListChecks },
  { key: 'event', label: '事件', icon: Clock },
  { key: 'reminder', label: '提醒', icon: BellRing },
  { key: 'template', label: '模板', icon: LayoutTemplate },
]

// 一个可拖拽 + 可编辑 + 可删除的条目行
function ItemRow({
  dragId,
  dragData,
  disabled,
  color,
  label,
  tag,
  editFields,
  categoryId,
  showCategory,
  onEditClick,
  onSave,
  onDelete,
}: {
  dragId: string
  dragData: DragData
  disabled?: boolean
  color: string
  label: string
  tag?: string
  editFields: { value: string; placeholder: string; mono?: boolean }[]
  categoryId?: string | null
  showCategory?: boolean
  onEditClick?: () => void
  onSave: (values: string[], categoryId: string | null) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dragId, data: dragData, disabled })
  const [editing, setEditing] = useState(false)
  const [vals, setVals] = useState<string[]>(editFields.map((f) => f.value))
  const [catVal, setCatVal] = useState<string | null>(categoryId ?? null)
  const [busy, setBusy] = useState(false)

  const startEdit = () => { setVals(editFields.map((f) => f.value)); setCatVal(categoryId ?? null); setEditing(true) }
  const save = async () => {
    if (busy) return
    setBusy(true)
    try { await onSave(vals, catVal); setEditing(false) } finally { setBusy(false) }
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-1 rounded-lg border border-nd-accent bg-nd-bg p-1.5">
        {editFields.map((f, i) => (
          <input
            key={i}
            value={vals[i]}
            onChange={(e) => setVals((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
            onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
            placeholder={f.placeholder}
            autoFocus={i === 0}
            className={`w-full rounded border border-nd-border bg-nd-surface px-2 py-1 text-xs text-nd-text-primary outline-none focus:border-nd-accent ${f.mono ? 'font-mono' : ''}`}
          />
        ))}
        {showCategory && <CategorySelect value={catVal} onChange={setCatVal} className="w-full" />}
        <div className="flex justify-end gap-1">
          <button onClick={() => setEditing(false)} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:bg-nd-hover"><X size={13} /></button>
          <button onClick={save} className="flex h-6 w-6 items-center justify-center rounded bg-nd-accent text-white hover:bg-nd-accent-hover"><Check size={13} /></button>
        </div>
      </div>
    )
  }

  return (
    <div className={`group flex items-center gap-1 rounded-lg border border-nd-border bg-nd-bg pr-1 ${isDragging ? 'opacity-40' : ''}`}>
      {/* 拖拽手柄 + 内容 */}
      <div
        ref={setNodeRef}
        {...(disabled ? {} : listeners)}
        {...attributes}
        className={`flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5 text-xs text-nd-text-primary ${disabled ? '' : 'cursor-grab active:cursor-grabbing'}`}
      >
        {!disabled && <GripVertical size={12} className="shrink-0 text-nd-text-tertiary" />}
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        {tag && <span className="shrink-0 rounded bg-nd-hover px-1 text-[10px] text-nd-text-tertiary">{tag}</span>}
        <span className="truncate">{label}</span>
      </div>
      {/* 操作 */}
      <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
        <button onClick={() => (onEditClick ? onEditClick() : startEdit())} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:text-nd-accent" aria-label="编辑"><Pencil size={12} /></button>
        <button onClick={() => onDelete()} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:text-red-500" aria-label="删除"><Trash2 size={12} /></button>
      </div>
    </div>
  )
}

export default function CalendarSidebar({
  todos,
  events,
  reminders,
  templates,
  onChanged,
  categoryFilter,
  setCategoryFilter,
  catMatch,
}: {
  todos: TodoDTO[]
  events: EventDTO[]
  reminders: ReminderDTO[]
  templates: TemplateDTO[]
  onChanged: () => void
  categoryFilter: string | null
  setCategoryFilter: (v: string | null) => void
  catMatch: (cid: string | null) => boolean
}) {
  const { categoryMap, categories } = useSchedule()
  const [tab, setTab] = useState<Tab>('todo')
  const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')

  // 与日历筛选联动:用共享的 categoryFilter + 向下汇总匹配
  const fTodos = todos.filter((t) => catMatch(t.categoryId))
  const fEvents = events.filter((e) => catMatch(e.categoryId))
  const fReminders = reminders.filter((r) => catMatch(r.categoryId))
  const fTemplates = templates.filter((t) => catMatch((t.payload as { categoryId?: string | null })?.categoryId ?? null))

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Tab 切换 */}
      <div className="grid grid-cols-4 gap-0.5 border-b border-nd-border p-1.5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
              tab === key ? 'bg-nd-accent-muted text-nd-accent' : 'text-nd-text-secondary hover:bg-nd-hover'
            }`}
            title={label}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* 分类过滤(与日历联动):前 3 个 chip + 其余下拉 */}
      {categories.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto border-b border-nd-border px-2 py-1.5">
          <button onClick={() => setCategoryFilter(null)} className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${!categoryFilter ? 'bg-nd-accent-muted text-nd-accent' : 'text-nd-text-secondary hover:bg-nd-hover'}`}>全部</button>
          {categories.slice(0, 3).map((c) => (
            <button key={c.id} onClick={() => setCategoryFilter(categoryFilter === c.id ? null : c.id)} className={`flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] ${categoryFilter === c.id ? 'border-nd-accent bg-nd-accent-muted text-nd-accent' : 'border-nd-border text-nd-text-secondary hover:bg-nd-hover'}`}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.name}
            </button>
          ))}
          {categories.length > 3 && (
            <select
              value={categories.slice(3).some((c) => c.id === categoryFilter) ? (categoryFilter ?? '') : ''}
              onChange={(e) => setCategoryFilter(e.target.value || null)}
              className="shrink-0 rounded-md border border-nd-border bg-nd-surface px-1 py-0.5 text-[11px] text-nd-text-primary outline-none focus:border-nd-accent"
            >
              <option value="">更多</option>
              {categories.slice(3).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>
      )}

      {/* 内容区(新增默认用当前筛选分类,故按 categoryFilter 重挂载) */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'todo' && <TodoPanel key={categoryFilter ?? ''} todos={fTodos} color={color} onChanged={onChanged} defaultCategory={categoryFilter} />}
        {tab === 'event' && <EventPanel key={categoryFilter ?? ''} events={fEvents} color={color} onChanged={onChanged} defaultCategory={categoryFilter} />}
        {tab === 'reminder' && <ReminderPanel key={categoryFilter ?? ''} reminders={fReminders} color={color} onChanged={onChanged} defaultCategory={categoryFilter} />}
        {tab === 'template' && <TemplatePanel key={categoryFilter ?? ''} templates={fTemplates} onChanged={onChanged} defaultCategory={categoryFilter} />}
      </div>

      <p className="border-t border-nd-border px-3 py-2 text-[10px] text-nd-text-tertiary">
        {tab === 'reminder' ? '拖到日历:一次性提醒改期,周期提醒改到该日期' : '拖动条目到日历上的某一天'}
      </p>
    </div>
  )
}

/* ---------------- 待办 ---------------- */
function TodoPanel({ todos, color, onChanged, defaultCategory }: { todos: TodoDTO[]; color: (c: string | null) => string; onChanged: () => void; defaultCategory: string | null }) {
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(defaultCategory)
  const add = async () => {
    if (!title.trim()) return
    const at = new Date(); at.setHours(9, 0, 0, 0)
    await createTodo({ title: title.trim(), planStart: at.toISOString(), categoryId })
    setTitle('')
    onChanged()
  }
  return (
    <div className="flex flex-col gap-2">
      <AddBox value={title} onChange={setTitle} onAdd={add} placeholder="添加待办(默认今天)" categoryId={categoryId} setCategoryId={setCategoryId} />
      {todos.length === 0 ? <Empty /> : todos.map((t) => (
        <ItemRow
          key={t.id}
          dragId={`side-todo-${t.id}`}
          dragData={{ source: 'todo', id: t.id, iso: t.planStart, title: t.title, color: color(t.categoryId), categoryId: t.categoryId }}
          color={color(t.categoryId)}
          label={`${format(new Date(t.planStart), 'M/d')} ${t.title}`}
          editFields={[{ value: t.title, placeholder: '标题' }]}
          categoryId={t.categoryId}
          showCategory
          onSave={async ([title], catId) => { if (title.trim()) { await updateTodo(t.id, { title: title.trim(), categoryId: catId }); onChanged() } }}
          onDelete={async () => { await deleteTodo(t.id); onChanged() }}
        />
      ))}
    </div>
  )
}

/* ---------------- 事件 ---------------- */
function EventPanel({ events, color, onChanged, defaultCategory }: { events: EventDTO[]; color: (c: string | null) => string; onChanged: () => void; defaultCategory: string | null }) {
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(defaultCategory)
  const add = async () => {
    if (!title.trim()) return
    await createEvent({ title: title.trim(), categoryId })
    setTitle('')
    onChanged()
  }
  return (
    <div className="flex flex-col gap-2">
      <AddBox value={title} onChange={setTitle} onAdd={add} placeholder="记录事件(此刻)" categoryId={categoryId} setCategoryId={setCategoryId} />
      {events.length === 0 ? <Empty /> : events.map((e) => (
        <ItemRow
          key={e.id}
          dragId={`side-event-${e.id}`}
          dragData={{ source: 'event', id: e.id, iso: e.occurredAt, title: e.title, color: color(e.categoryId), categoryId: e.categoryId }}
          color={color(e.categoryId)}
          label={`${format(new Date(e.occurredAt), 'M/d')} ${e.title}`}
          editFields={[{ value: e.title, placeholder: '标题' }]}
          categoryId={e.categoryId}
          showCategory
          onSave={async ([title], catId) => { if (title.trim()) { await updateEvent(e.id, { title: title.trim(), categoryId: catId }); onChanged() } }}
          onDelete={async () => { await deleteEvent(e.id); onChanged() }}
        />
      ))}
    </div>
  )
}

function toLocalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/* ---------------- 提醒 ---------------- */
function ReminderPanel({ reminders, color, onChanged, defaultCategory }: { reminders: ReminderDTO[]; color: (c: string | null) => string; onChanged: () => void; defaultCategory: string | null }) {
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<'cron' | 'date'>('cron')
  const [cron, setCron] = useState('0 9 * * *')
  const [dateVal, setDateVal] = useState(toLocalInput(new Date()))
  const [categoryId, setCategoryId] = useState<string | null>(defaultCategory)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<ReminderDTO | null>(null)
  const add = async () => {
    if (!title.trim()) return
    if (mode === 'cron') {
      if (!isValidCron(cron.trim())) return setError('cron 无效')
      await createReminder({ title: title.trim(), cronExpr: cron.trim(), categoryId })
    } else {
      await createReminder({ title: title.trim(), remindAt: new Date(dateVal).toISOString(), categoryId })
    }
    setError('')
    setTitle('')
    onChanged()
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1.5 rounded-lg border border-nd-border bg-nd-bg p-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="提醒标题" className="w-full rounded border border-nd-border bg-nd-surface px-2 py-1 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
        {/* 模式切换:周期 cron / 指定日期 */}
        <div className="flex gap-0.5 rounded bg-nd-hover p-0.5">
          {(['cron', 'date'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`flex-1 rounded py-0.5 text-[11px] font-medium ${mode === m ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'}`}>
              {m === 'cron' ? '周期' : '指定日期'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {mode === 'cron' ? (
            <input value={cron} onChange={(e) => setCron(e.target.value)} placeholder="cron" className="min-w-0 flex-1 rounded border border-nd-border bg-nd-surface px-2 py-1 font-mono text-[11px] text-nd-text-primary outline-none focus:border-nd-accent" />
          ) : (
            <input type="datetime-local" value={dateVal} onChange={(e) => setDateVal(e.target.value)} className="min-w-0 flex-1 rounded border border-nd-border bg-nd-surface px-2 py-1 text-[11px] text-nd-text-primary outline-none focus:border-nd-accent" />
          )}
          <button onClick={add} className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-nd-accent text-white hover:bg-nd-accent-hover"><Plus size={14} /></button>
        </div>
        <CategorySelect value={categoryId} onChange={setCategoryId} className="w-full" />
        {error && <p className="text-[10px] text-red-500">{error}</p>}
      </div>
      {reminders.length === 0 ? <Empty /> : reminders.map((r) => {
        const oneTime = !!r.remindAt
        return (
          <ItemRow
            key={r.id}
            dragId={`side-rem-${r.id}`}
            // 一次性提醒拖动=改期;周期提醒拖动=把 cron 月/日调整到落点
            dragData={oneTime
              ? { source: 'reminder', id: r.id, iso: r.remindAt!, title: r.title, color: color(r.categoryId), categoryId: r.categoryId }
              : { source: 'reminderCron', id: r.id, cronExpr: r.cronExpr ?? '0 9 * * *', title: r.title, color: color(r.categoryId), categoryId: r.categoryId }}
            color={color(r.categoryId)}
            label={oneTime ? `${format(new Date(r.remindAt!), 'M/d HH:mm')} ${r.title}` : `${r.title} · ${r.cronExpr}`}
            editFields={oneTime
              ? [{ value: r.title, placeholder: '标题' }]
              : [{ value: r.title, placeholder: '标题' }, { value: r.cronExpr ?? '', placeholder: 'cron', mono: true }]}
            categoryId={r.categoryId}
            showCategory
            onEditClick={() => setEditing(r)}
            onSave={async () => { /* 由弹框处理 */ }}
            onDelete={async () => { await deleteReminder(r.id); onChanged() }}
          />
        )
      })}
      {editing && (
        <ReminderEditDialog
          reminder={editing}
          onClose={() => setEditing(null)}
          onSaved={onChanged}
        />
      )}
    </div>
  )
}

/* ---------------- 模板 ---------------- */
function TemplatePanel({ templates, onChanged, defaultCategory }: { templates: TemplateDTO[]; onChanged: () => void; defaultCategory: string | null }) {
  const [name, setName] = useState('')
  const [type, setType] = useState<'TODO' | 'EVENT' | 'BLOCK'>('BLOCK')
  const [dur, setDur] = useState(45)
  const [categoryId, setCategoryId] = useState<string | null>(defaultCategory)
  const add = async () => {
    if (!name.trim()) return
    const payload: Record<string, unknown> = { title: name.trim(), categoryId }
    if (type === 'BLOCK') payload.durationMin = dur
    await createTemplate({ type, name: name.trim(), payload })
    setName('')
    onChanged()
  }
  const dragTemplates = templates.filter((t) => t.type === 'TODO' || t.type === 'EVENT' || t.type === 'BLOCK')
  const tagOf = (t: 'TODO' | 'EVENT' | 'BLOCK') => (t === 'TODO' ? '待办' : t === 'EVENT' ? '事件' : '计划')
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1.5 rounded-lg border border-nd-border bg-nd-bg p-2">
        <div className="flex gap-0.5 rounded bg-nd-hover p-0.5">
          {(['BLOCK', 'TODO', 'EVENT'] as const).map((t) => (
            <button key={t} onClick={() => setType(t)} className={`flex-1 rounded py-0.5 text-[11px] font-medium ${type === t ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'}`}>
              {tagOf(t)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder={type === 'BLOCK' ? '科目/项目名(如 语文)' : '模板名'} className="min-w-0 flex-1 rounded border border-nd-border bg-nd-surface px-2 py-1 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
          {type === 'BLOCK' && <input type="number" min={5} step={5} value={dur} onChange={(e) => setDur(Math.max(5, +e.target.value || 5))} className="w-12 rounded border border-nd-border bg-nd-surface px-1 py-1 text-[11px] text-nd-text-primary outline-none focus:border-nd-accent" title="时长(分)" />}
          <button onClick={add} className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-nd-accent text-white hover:bg-nd-accent-hover"><Plus size={14} /></button>
        </div>
        <CategorySelect value={categoryId} onChange={setCategoryId} className="w-full" />
        {type === 'BLOCK' && <p className="text-[10px] text-nd-text-tertiary">科目蓝图:拖到周/日视图排课(生成重复块)</p>}
      </div>
      {dragTemplates.length === 0 ? <Empty text="暂无模板" /> : dragTemplates.map((t) => (
        <ItemRow
          key={t.id}
          dragId={`side-tpl-${t.id}`}
          dragData={t.type === 'BLOCK' ? { source: 'blockTpl', template: t } : { source: 'template', template: t }}
          color="var(--color-accent)"
          label={t.name}
          tag={tagOf(t.type as 'TODO' | 'EVENT' | 'BLOCK')}
          editFields={[{ value: t.name, placeholder: '模板名' }]}
          categoryId={(t.payload as { categoryId?: string | null })?.categoryId ?? null}
          showCategory
          onSave={async ([name], catId) => {
            if (!name.trim()) return
            const payload = { ...(t.payload as Record<string, unknown>), title: name.trim(), categoryId: catId }
            await updateTemplate(t.id, { name: name.trim(), payload }); onChanged()
          }}
          onDelete={async () => { await deleteTemplate(t.id); onChanged() }}
        />
      ))}
    </div>
  )
}

/* ---------------- 共用小组件 ---------------- */
function AddBox({ value, onChange, onAdd, placeholder, categoryId, setCategoryId }: { value: string; onChange: (v: string) => void; onAdd: () => void; placeholder: string; categoryId: string | null; setCategoryId: (v: string | null) => void }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-nd-border bg-nd-bg p-2">
      <div className="flex items-center gap-1">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onAdd()}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded border border-nd-border bg-nd-surface px-2 py-1 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
        />
        <button onClick={onAdd} className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-nd-accent text-white hover:bg-nd-accent-hover" aria-label="添加">
          <Plus size={14} />
        </button>
      </div>
      <CategorySelect value={categoryId} onChange={setCategoryId} className="w-full" />
    </div>
  )
}

function Empty({ text = '暂无' }: { text?: string }) {
  return <p className="px-1 py-2 text-[11px] text-nd-text-tertiary">{text}</p>
}
