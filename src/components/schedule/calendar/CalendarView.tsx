"use client"

import { useState, useEffect, useCallback, useMemo } from 'react'
import { ChevronLeft, ChevronRight, PanelLeftOpen, PanelLeftClose, BellRing } from 'lucide-react'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  useDraggable,
  useDroppable,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  getMonthMatrix,
  getWeekDays,
  getYearMonths,
  getVisibleRange,
  shiftAnchor,
  formatAnchorTitle,
  dateKey,
  WEEKDAY_LABELS,
  isSameMonth,
  isToday,
  format,
} from '@/lib/schedule/date'
import {
  getCalendar,
  listTemplates,
  listTodos,
  listEvents,
  listReminders,
  createTodo,
  createEvent,
  updateTodo,
  updateEvent,
  type CalendarData,
  type TemplateDTO,
  type TodoDTO,
  type EventDTO,
  type ReminderDTO,
} from '../api'
import { useSchedule } from '../ScheduleContext'
import CalendarSidebar from './CalendarSidebar'
import CategoryManager from '../CategoryManager'
import { combineDayTime, dayAtNineISO, dayAtHourISO, type DragData, type DropData } from './dragTypes'

// 顶部工具栏状态记忆
const LS = { view: 'nodepad-sched-view', filter: 'nodepad-sched-filter', cat: 'nodepad-sched-cat' }
function readLS(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function writeLS(key: string, val: string) {
  try { localStorage.setItem(key, val) } catch { /* */ }
}

export type CalendarViewMode = 'year' | 'month' | 'week' | 'day'
type Filter = 'all' | 'todo' | 'event' | 'reminder'

const VIEW_TABS: { key: CalendarViewMode; label: string }[] = [
  { key: 'year', label: '年' },
  { key: 'month', label: '月' },
  { key: 'week', label: '周' },
  { key: 'day', label: '日' },
]
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'todo', label: '待办' },
  { key: 'event', label: '事件' },
  { key: 'reminder', label: '提醒' },
]

// 日视图时间段划分
const DAY_SEGMENTS: { label: string; hours: number[] }[] = [
  { label: '上午', hours: [6, 7, 8, 9, 10, 11] },
  { label: '下午', hours: [12, 13, 14, 15, 16, 17] },
  { label: '晚上', hours: [18, 19, 20, 21, 22, 23] },
  { label: '凌晨', hours: [0, 1, 2, 3, 4, 5] },
]

interface CalItem {
  kind: 'todo' | 'event' | 'reminder'
  id?: string
  iso?: string
  title: string
  color: string
  done?: boolean
  time?: string
  hour?: number
  dateLabel?: string
}

export default function CalendarView() {
  const { categoryMap, categories } = useSchedule()
  const [anchor, setAnchor] = useState<Date>(new Date())
  const [view, setView] = useState<CalendarViewMode>(() => (readLS(LS.view) as CalendarViewMode) || 'month')
  const [filter, setFilter] = useState<Filter>(() => (readLS(LS.filter) as Filter) || 'all')
  const [categoryFilter, setCategoryFilter] = useState<string | null>(() => readLS(LS.cat) || null)
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true))
  const [showManager, setShowManager] = useState(false)

  // 记忆顶部工具栏状态
  useEffect(() => { writeLS(LS.view, view) }, [view])
  useEffect(() => { writeLS(LS.filter, filter) }, [filter])
  useEffect(() => { writeLS(LS.cat, categoryFilter ?? '') }, [categoryFilter])

  const [data, setData] = useState<CalendarData | null>(null)
  const [todos, setTodos] = useState<TodoDTO[]>([])
  const [events, setEvents] = useState<EventDTO[]>([])
  const [reminders, setReminders] = useState<ReminderDTO[]>([])
  const [templates, setTemplates] = useState<TemplateDTO[]>([])
  const [activeDrag, setActiveDrag] = useState<{ label: string; color: string } | null>(null)

  // 桌面:鼠标移动 5px 触发拖拽;移动端:长按 200ms 触发(短滑动仍可滚动页面)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  )

  const range = useMemo(() => {
    if (view === 'year') {
      const y = anchor.getFullYear()
      return { start: new Date(y, 0, 1, 0, 0, 0), end: new Date(y, 11, 31, 23, 59, 59) }
    }
    return getVisibleRange(anchor, view)
  }, [anchor, view])

  useEffect(() => {
    getCalendar(range.start.toISOString(), range.end.toISOString()).then(setData).catch(() => {})
  }, [range])

  useEffect(() => {
    listTodos().then(setTodos).catch(() => {})
    listEvents().then(setEvents).catch(() => {})
    listReminders().then(setReminders).catch(() => {})
    listTemplates().then(setTemplates).catch(() => {})
  }, [])

  const reloadAll = useCallback(async () => {
    getCalendar(range.start.toISOString(), range.end.toISOString()).then(setData).catch(() => {})
    listTodos().then(setTodos).catch(() => {})
    listEvents().then(setEvents).catch(() => {})
    listReminders().then(setReminders).catch(() => {})
    listTemplates().then(setTemplates).catch(() => {})
  }, [range])

  const itemsByDay = useMemo(() => {
    const map: Record<string, CalItem[]> = {}
    const push = (k: string, it: CalItem) => { (map[k] ??= []).push(it) }
    const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')
    const show = (kind: Filter) => filter === 'all' || filter === kind
    const matchCat = (cid: string | null) => !categoryFilter || cid === categoryFilter
    if (data) {
      if (show('todo')) for (const t of data.todos) { if (!matchCat(t.categoryId)) continue; const d = new Date(t.planStart); push(dateKey(d), { kind: 'todo', id: t.id, iso: t.planStart, title: t.title, color: color(t.categoryId), done: t.done, hour: d.getHours() }) }
      if (show('event')) for (const e of data.events) { if (!matchCat(e.categoryId)) continue; const d = new Date(e.occurredAt); push(dateKey(d), { kind: 'event', id: e.id, iso: e.occurredAt, title: e.title, color: color(e.categoryId), hour: d.getHours() }) }
      if (show('reminder')) for (const r of data.reminderInstances) { if (!matchCat(r.categoryId)) continue; push(r.dateKey, { kind: 'reminder', title: r.title, color: color(r.categoryId), time: r.time, hour: parseInt(r.time.slice(0, 2), 10) }) }
    }
    return map
  }, [data, categoryMap, filter, categoryFilter])

  // 年视图:按月聚合待办/事件(可拖拽、带日期),并套用筛选
  const monthSummary = useMemo(() => {
    const map: Record<number, CalItem[]> = {}
    const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')
    const show = (kind: Filter) => filter === 'all' || filter === kind
    const matchCat = (cid: string | null) => !categoryFilter || cid === categoryFilter
    if (data && view === 'year') {
      if (show('todo')) for (const t of data.todos) { if (!matchCat(t.categoryId)) continue; const d = new Date(t.planStart); (map[d.getMonth()] ??= []).push({ kind: 'todo', id: t.id, iso: t.planStart, title: t.title, color: color(t.categoryId), done: t.done, dateLabel: format(d, 'M/d') }) }
      if (show('event')) for (const e of data.events) { if (!matchCat(e.categoryId)) continue; const d = new Date(e.occurredAt); (map[d.getMonth()] ??= []).push({ kind: 'event', id: e.id, iso: e.occurredAt, title: e.title, color: color(e.categoryId), dateLabel: format(d, 'M/d') }) }
    }
    return map
  }, [data, view, categoryMap, filter, categoryFilter])

  const go = (dir: -1 | 1) => setAnchor((a) => shiftAnchor(a, view, dir))

  const onDragStart = (e: DragStartEvent) => {
    const drag = e.active.data.current as DragData | undefined
    if (!drag) return
    if (drag.source === 'template') setActiveDrag({ label: drag.template.name, color: 'var(--color-accent)' })
    else setActiveDrag({ label: drag.title, color: drag.color })
  }

  const onDragEnd = async (e: DragEndEvent) => {
    setActiveDrag(null)
    const drag = e.active.data.current as DragData | undefined
    const drop = e.over?.data.current as DropData | undefined
    if (!drag || !drop) return
    const targetIso = drop.hour !== undefined ? dayAtHourISO(drop.dateKey, drop.hour) : null
    try {
      if (drag.source === 'template') {
        const payload = drag.template.payload as { title?: string; categoryId?: string | null }
        const at = targetIso ?? dayAtNineISO(drop.dateKey)
        if (drag.template.type === 'TODO') await createTodo({ title: payload.title || drag.template.name, planStart: at, categoryId: payload.categoryId ?? null })
        else if (drag.template.type === 'EVENT') await createEvent({ title: payload.title || drag.template.name, occurredAt: at, categoryId: payload.categoryId ?? null })
        else return
      } else if (drag.source === 'todo') {
        await updateTodo(drag.id, { planStart: targetIso ?? combineDayTime(drop.dateKey, drag.iso) })
      } else if (drag.source === 'event') {
        await updateEvent(drag.id, { occurredAt: targetIso ?? combineDayTime(drop.dateKey, drag.iso) })
      }
      await reloadAll()
    } catch { /* 忽略 */ }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveDrag(null)}>
      <div className="relative flex h-full min-h-0">
        {/* 侧边栏:桌面为并排栏,移动端为覆盖抽屉 */}
        {sidebarOpen && (
          <>
            <div className="absolute inset-0 z-10 bg-black/30 md:hidden" onClick={() => setSidebarOpen(false)} />
            <aside className="absolute inset-y-0 left-0 z-20 flex w-60 max-w-[80vw] shrink-0 flex-col border-r border-nd-border bg-nd-surface md:relative md:z-auto md:max-w-none">
              <CalendarSidebar todos={todos} events={events} reminders={reminders} templates={templates} onChanged={reloadAll} />
            </aside>
          </>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* 工具栏 */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
            <div className="flex items-center gap-2">
              <button onClick={() => setSidebarOpen((s) => !s)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" title={sidebarOpen ? '收起侧栏' : '展开侧栏'}>
                {sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
              </button>
              <button onClick={() => go(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" aria-label="上一个"><ChevronLeft size={18} /></button>
              <button onClick={() => go(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" aria-label="下一个"><ChevronRight size={18} /></button>
              <button onClick={() => setAnchor(new Date())} className="ml-1 rounded-lg border border-nd-border px-3 py-1.5 text-xs font-medium text-nd-text-secondary hover:bg-nd-hover">今天</button>
              <h2 className="ml-2 text-sm font-semibold text-nd-text-primary">{formatAnchorTitle(anchor, view)}</h2>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                {FILTERS.map((f) => (
                  <button key={f.key} onClick={() => setFilter(f.key)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${filter === f.key ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{f.label}</button>
                ))}
              </div>
              {/* 分类快捷筛选:前 5 个 chip + 其余在下拉 + 管理 */}
              <div className="flex items-center gap-1 overflow-x-auto">
                {categories.slice(0, 5).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCategoryFilter(categoryFilter === c.id ? null : c.id)}
                    className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs transition-colors ${categoryFilter === c.id ? 'border-nd-accent bg-nd-accent-muted text-nd-accent' : 'border-nd-border text-nd-text-secondary hover:bg-nd-hover'}`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </button>
                ))}
                <select
                  value={categories.slice(5).some((c) => c.id === categoryFilter) ? (categoryFilter ?? '') : ''}
                  onChange={(e) => {
                    if (e.target.value === '__manage__') { setShowManager(true); return }
                    if (e.target.value === '__all__') { setCategoryFilter(null); return }
                    setCategoryFilter(e.target.value || null)
                  }}
                  className="shrink-0 rounded-lg border border-nd-border bg-nd-surface px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
                  title="更多分类 / 管理"
                >
                  <option value="">{categoryFilter ? '更多分类' : '全部分类'}</option>
                  {categoryFilter && <option value="__all__">全部分类</option>}
                  {categories.slice(5).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  <option value="__manage__">⚙ 管理分类…</option>
                </select>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                {VIEW_TABS.map((tab) => (
                  <button key={tab.key} onClick={() => setView(tab.key)} className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${view === tab.key ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{tab.label}</button>
                ))}
              </div>
            </div>
          </div>

          {/* 内容区:占满剩余高度 */}
          <div className="min-h-0 flex-1 px-3 pb-4 sm:px-5 sm:pb-5">
            {view === 'month' && <MonthGrid anchor={anchor} itemsByDay={itemsByDay} onPickWeek={(d) => { setAnchor(d); setView('week') }} />}
            {view === 'week' && <WeekGrid anchor={anchor} itemsByDay={itemsByDay} onPickDay={(d) => { setAnchor(d); setView('day') }} />}
            {view === 'day' && <DayView anchor={anchor} itemsByDay={itemsByDay} />}
            {view === 'year' && <YearGrid anchor={anchor} monthSummary={monthSummary} dragging={!!activeDrag} onPickMonth={(d) => { setAnchor(d); setView('month') }} />}
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeDrag ? (
          <div className="inline-flex w-max max-w-[70vw] items-center gap-1.5 rounded-lg border border-nd-accent bg-nd-surface px-2 py-1 text-xs text-nd-text-primary shadow-nd-lg">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: activeDrag.color }} />
            <span className="whitespace-nowrap">{activeDrag.label}</span>
          </div>
        ) : null}
      </DragOverlay>

      {showManager && <CategoryManager onClose={() => setShowManager(false)} />}
    </DndContext>
  )
}

/* --------- 可拖拽日历条目 --------- */
function ItemChip({ item }: { item: CalItem }) {
  const draggable = item.kind !== 'reminder' && item.id && item.iso
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `cal-${item.kind}-${item.id ?? item.title}`,
    data: item.id && item.iso && item.kind !== 'reminder'
      ? ({ source: item.kind, id: item.id, iso: item.iso, title: item.title, color: item.color } as DragData)
      : undefined,
    disabled: !draggable,
  })
  return (
    <div
      ref={setNodeRef}
      {...(draggable ? listeners : {})}
      {...attributes}
      className={`flex items-center gap-1 truncate rounded px-1 py-0.5 text-[10px] leading-tight ${draggable ? 'cursor-grab active:cursor-grabbing' : ''} ${isDragging ? 'opacity-40' : ''}`}
      style={{ backgroundColor: `${item.color}22` }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
      {item.kind === 'reminder' && <BellRing size={9} className="shrink-0 text-nd-text-tertiary" />}
      {item.dateLabel && <span className="shrink-0 font-medium text-nd-text-tertiary">{item.dateLabel}</span>}
      <span className={`truncate ${item.done ? 'text-nd-text-tertiary line-through' : 'text-nd-text-secondary'}`}>
        {item.time ? `${item.time} ` : ''}{item.title}
      </span>
    </div>
  )
}

function DroppableDay({ dayKey, hour, children, className }: { dayKey: string; hour?: number; children: React.ReactNode; className?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${dayKey}${hour !== undefined ? `-h${hour}` : ''}`, data: { dateKey: dayKey, hour } })
  return (
    <div ref={setNodeRef} className={`${className ?? ''} ${isOver ? 'ring-2 ring-inset ring-nd-accent' : ''}`}>
      {children}
    </div>
  )
}

/* ---------------- 月视图(占满高度) ---------------- */
function MonthGrid({ anchor, itemsByDay, onPickWeek }: { anchor: Date; itemsByDay: Record<string, CalItem[]>; onPickWeek: (d: Date) => void }) {
  const weeks = getMonthMatrix(anchor)
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-nd-border">
      <div className="grid shrink-0 grid-cols-7 border-b border-nd-border bg-nd-surface">
        {WEEKDAY_LABELS.map((w) => <div key={w} className="py-2 text-center text-xs font-medium text-nd-text-tertiary">{w}</div>)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-7" style={{ gridTemplateRows: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
        {weeks.flat().map((day, i) => {
          const inMonth = isSameMonth(day, anchor)
          const today = isToday(day)
          const key = dateKey(day)
          const items = itemsByDay[key] ?? []
          return (
            <DroppableDay key={i} dayKey={key} className={`flex min-h-0 flex-col border-b border-r border-nd-border-light p-1.5 ${(i + 1) % 7 === 0 ? 'border-r-0' : ''} ${inMonth ? 'bg-nd-surface' : 'bg-nd-bg'}`}>
              <button onClick={() => onPickWeek(day)} title="查看本周" className={`mb-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs hover:bg-nd-hover ${today ? 'bg-nd-accent font-semibold text-white' : inMonth ? 'text-nd-text-primary' : 'text-nd-text-tertiary'}`}>{format(day, 'd')}</button>
              <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
                {items.map((it, idx) => <ItemChip key={idx} item={it} />)}
              </div>
            </DroppableDay>
          )
        })}
      </div>
    </div>
  )
}

/* --------- 共享:一天的时间段 + 小时槽(小时均分高度) --------- */
function DaySegments({ dayKey, items, orientation }: { dayKey: string; items: CalItem[]; orientation: 'row' | 'stack' }) {
  const byHour = (h: number) => items.filter((it) => (it.hour ?? 9) === h)
  const compact = orientation === 'stack'
  const outer = orientation === 'row'
    ? 'grid h-full grid-cols-2 grid-rows-2 gap-3 lg:grid-cols-4 lg:grid-rows-1'
    : 'flex h-full min-h-0 flex-col gap-1'
  return (
    <div className={outer}>
      {DAY_SEGMENTS.map((seg) => (
        <div key={seg.label} className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-nd-border bg-nd-surface">
          <div className={`shrink-0 border-b border-nd-border font-semibold text-nd-text-primary ${compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-3 py-2 text-xs'}`}>{seg.label}</div>
          <div className="flex min-h-0 flex-1 flex-col divide-y divide-nd-border-light">
            {seg.hours.map((h) => (
              <DroppableDay key={h} dayKey={dayKey} hour={h} className="flex min-h-0 flex-1 gap-1 px-1.5 py-0.5">
                <span className={`shrink-0 pt-0.5 text-right text-[10px] text-nd-text-tertiary ${compact ? 'w-4' : 'w-9'}`}>{compact ? String(h) : `${String(h).padStart(2, '0')}:00`}</span>
                <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
                  {byHour(h).map((it, idx) => <ItemChip key={idx} item={it} />)}
                </div>
              </DroppableDay>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------------- 周视图(每天复用日视图时间段结构) ---------------- */
function WeekGrid({ anchor, itemsByDay, onPickDay }: { anchor: Date; itemsByDay: Record<string, CalItem[]>; onPickDay: (d: Date) => void }) {
  const days = getWeekDays(anchor)
  return (
    <div className="h-full overflow-x-auto">
    <div className="grid h-full min-w-[640px] grid-cols-7 gap-2 md:min-w-0">
      {days.map((day, i) => {
        const today = isToday(day)
        const key = dateKey(day)
        const items = itemsByDay[key] ?? []
        return (
          <div key={i} className="flex min-h-0 flex-col">
            <button onClick={() => onPickDay(day)} title="查看当天" className="mb-1 flex shrink-0 items-center justify-between rounded-lg px-1 py-0.5 hover:bg-nd-hover">
              <span className="text-xs text-nd-text-tertiary">{WEEKDAY_LABELS[i]}</span>
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${today ? 'bg-nd-accent font-semibold text-white' : 'text-nd-text-primary'}`}>{format(day, 'd')}</span>
            </button>
            <div className="min-h-0 flex-1">
              <DaySegments dayKey={key} items={items} orientation="stack" />
            </div>
          </div>
        )
      })}
    </div>
    </div>
  )
}

/* ---------------- 日视图(时间段 + 小时槽,小时均分高度) ---------------- */
function DayView({ anchor, itemsByDay }: { anchor: Date; itemsByDay: Record<string, CalItem[]> }) {
  const key = dateKey(anchor)
  const items = itemsByDay[key] ?? []
  return <DaySegments dayKey={key} items={items} orientation="row" />
}

/* ---------------- 年视图(每月内容卡片 / 拖拽时显示日期格) ---------------- */
function YearGrid({ anchor, monthSummary, dragging, onPickMonth }: { anchor: Date; monthSummary: Record<number, CalItem[]>; dragging: boolean; onPickMonth: (d: Date) => void }) {
  const months = getYearMonths(anchor)
  return (
    <div className="grid h-full auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {months.map((m, idx) => (
        <MonthCard key={idx} month={m} monthIndex={idx} items={monthSummary[idx] ?? []} dragging={dragging} onOpen={() => onPickMonth(m)} />
      ))}
    </div>
  )
}

function MonthCard({ month, monthIndex, items, dragging, onOpen }: { month: Date; monthIndex: number; items: CalItem[]; dragging: boolean; onOpen: () => void }) {
  return (
    <div onDoubleClick={onOpen} title="双击进入该月" className="flex min-h-0 cursor-pointer flex-col rounded-xl border border-nd-border bg-nd-surface p-2.5">
      <div className="mb-1.5 flex shrink-0 items-center justify-between">
        <span className="text-xs font-semibold text-nd-text-primary">{monthIndex + 1} 月</span>
        {items.length > 0 && <span className="rounded-full bg-nd-accent-muted px-1.5 text-[10px] text-nd-accent">{items.length}</span>}
      </div>

      {/* 内容始终挂载(拖拽源不卸载),拖拽时在其上叠加可放置的日期格 */}
      <div className="relative min-h-0 flex-1">
        <div className="flex h-full flex-col gap-0.5 overflow-y-auto">
          {items.length === 0 ? (
            <p className="pt-2 text-center text-[11px] text-nd-text-tertiary">无安排</p>
          ) : (
            items.map((it, idx) => <ItemChip key={idx} item={it} />)
          )}
        </div>
        {dragging && (
          <div className="absolute inset-0 z-10 rounded-md bg-nd-surface p-0.5">
            <MonthDayGrid month={month} />
          </div>
        )}
      </div>
    </div>
  )
}

function MonthDayGrid({ month }: { month: Date }) {
  const weeks = getMonthMatrix(month)
  return (
    <div className="grid min-h-0 flex-1 grid-cols-7 gap-0.5 overflow-hidden">
      {weeks.flat().map((day, i) => {
        const inMonth = isSameMonth(day, month)
        const today = isToday(day)
        const key = dateKey(day)
        return (
          <DroppableDay key={i} dayKey={key} className={`flex items-center justify-center rounded text-[9px] ${today ? 'bg-nd-accent font-semibold text-white' : inMonth ? 'bg-nd-bg text-nd-text-secondary hover:bg-nd-hover' : 'text-nd-text-tertiary/40'}`}>
            {format(day, 'd')}
          </DroppableDay>
        )
      })}
    </div>
  )
}
