"use client"

import { useState, useEffect, useCallback, useMemo, useRef, createContext, useContext } from 'react'
import { ChevronLeft, ChevronRight, PanelLeftOpen, PanelLeftClose, BellRing, Check } from 'lucide-react'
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
  type DragMoveEvent,
  type Modifier,
  type CollisionDetection,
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
  createReminder,
  createBlock,
  updateTodo,
  updateEvent,
  updateReminder,
  updateBlock,
  deleteTodo,
  deleteEvent,
  deleteReminder,
  deleteBlock,
  checkBlock,
  type CalendarData,
  type BlockDTO,
  type TemplateDTO,
  type TodoDTO,
  type EventDTO,
  type ReminderDTO,
} from '../api'
import { useSchedule } from '../ScheduleContext'
import CalendarSidebar from './CalendarSidebar'
import CategoryManager from '../CategoryManager'
import RoadmapView from '../roadmap/RoadmapView'
import { adjustCronToDate } from '@/lib/schedule/cron'
import { combineDayTime, dayAtNineISO, dayAtHourISO, blockDropPatch, type DragData, type DropData } from './dragTypes'
import BlockDialog from '../block/BlockDialog'

const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

// 供日历条目里的重复块调用:打开编辑 / 切换打卡
const BlockActions = createContext<{ edit: (id: string) => void; toggle: (id: string, date: string) => void } | null>(null)

// 拖拽悬浮预览:让光标位于条目左侧(不遮挡落点),垂直居中
const cursorAtLeft: Modifier = ({ activatorEvent, draggingNodeRect, transform }) => {
  if (draggingNodeRect && activatorEvent) {
    const e = activatorEvent as MouseEvent & { touches?: TouchList }
    const clientX = e.clientX ?? e.touches?.[0]?.clientX
    const clientY = e.clientY ?? e.touches?.[0]?.clientY
    if (clientX == null || clientY == null) return transform
    const offsetX = clientX - draggingNodeRect.left
    const offsetY = clientY - draggingNodeRect.top
    return { ...transform, x: transform.x + offsetX - 12, y: transform.y + offsetY - draggingNodeRect.height / 2 }
  }
  return transform
}

// 顶部工具栏状态记忆
const LS = { view: 'nodepad-sched-view', filter: 'nodepad-sched-filter', cat: 'nodepad-sched-cat', yearMode: 'nodepad-sched-yearmode', myMode: 'nodepad-sched-mymode', myYears: 'nodepad-sched-myyears', segMode: 'nodepad-sched-segmode' }
function readLS(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function writeLS(key: string, val: string) {
  try { localStorage.setItem(key, val) } catch { /* */ }
}

export type CalendarViewMode = 'multiyear' | 'year' | 'month' | 'week' | 'day'
type Filter = 'all' | 'todo' | 'event' | 'reminder' | 'block'

const VIEW_TABS: { key: CalendarViewMode; label: string }[] = [
  { key: 'multiyear', label: '多年' },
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
  { key: 'block', label: '计划' },
]

// 日视图时间段划分
const DAY_SEGMENTS: { label: string; hours: number[]; def: number }[] = [
  { label: '上午', hours: [6, 7, 8, 9, 10, 11], def: 9 },
  { label: '下午', hours: [12, 13, 14, 15, 16, 17], def: 14 },
  { label: '晚上', hours: [18, 19, 20, 21, 22, 23], def: 20 },
  { label: '凌晨', hours: [0, 1, 2, 3, 4, 5], def: 3 },
]

interface CalItem {
  kind: 'todo' | 'event' | 'reminder' | 'block'
  id?: string
  iso?: string
  title: string
  color: string
  done?: boolean
  time?: string
  hour?: number
  dateLabel?: string
  cron?: string
  uid?: string
  categoryId?: string | null
  durationMin?: number
  checkable?: boolean
  recurType?: string
  weekdays?: string | null
  startMinute?: number
  blockDate?: string
}

export default function CalendarView() {
  const { categoryMap, categories } = useSchedule()
  const [anchor, setAnchor] = useState<Date>(new Date())
  const [view, setView] = useState<CalendarViewMode>(() => (readLS(LS.view) as CalendarViewMode) || 'month')
  const [filter, setFilter] = useState<Filter>(() => (readLS(LS.filter) as Filter) || 'all')
  const [categoryFilter, setCategoryFilter] = useState<string | null>(() => readLS(LS.cat) || null)
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true))
  const [showManager, setShowManager] = useState(false)
  const [editingBlock, setEditingBlock] = useState<string | null>(null)
  const [yearMode, setYearMode] = useState<'month' | 'quarter'>(() => (readLS(LS.yearMode) as 'month' | 'quarter') || 'month')
  const [multiYearMode, setMultiYearMode] = useState<'goal' | 'normal'>(() => (readLS(LS.myMode) as 'goal' | 'normal') || 'goal')
  const [myStartYear, setMyStartYear] = useState(() => new Date().getFullYear())
  const [myYears, setMyYears] = useState(() => Number(readLS(LS.myYears)) || 5)
  const [segMode, setSegMode] = useState<'full' | 'segment' | 'ampm' | 'grid'>(() => (readLS(LS.segMode) as 'full' | 'segment' | 'ampm' | 'grid') || 'full')

  // 记忆顶部工具栏状态
  useEffect(() => { writeLS(LS.view, view) }, [view])
  useEffect(() => { writeLS(LS.filter, filter) }, [filter])
  useEffect(() => { writeLS(LS.cat, categoryFilter ?? '') }, [categoryFilter])
  useEffect(() => { writeLS(LS.yearMode, yearMode) }, [yearMode])
  useEffect(() => { writeLS(LS.myMode, multiYearMode) }, [multiYearMode])
  useEffect(() => { writeLS(LS.myYears, String(myYears)) }, [myYears])
  useEffect(() => { writeLS(LS.segMode, segMode) }, [segMode])

  const [data, setData] = useState<CalendarData | null>(null)
  const [todos, setTodos] = useState<TodoDTO[]>([])
  const [events, setEvents] = useState<EventDTO[]>([])
  const [reminders, setReminders] = useState<ReminderDTO[]>([])
  const [templates, setTemplates] = useState<TemplateDTO[]>([])
  const [activeDrag, setActiveDrag] = useState<{ label: string; color: string } | null>(null)
  // 拖动时按住 Ctrl/⌘ = 复制
  const copyRef = useRef(false)
  const [copyMode, setCopyMode] = useState(false)
  // 拖出内容区(无有效落点)= 删除
  const contentRef = useRef<HTMLDivElement>(null)
  const [dropOutside, setDropOutside] = useState(false)
  const detectCollision: CollisionDetection = useCallback((args) => {
    const p = args.pointerCoordinates
    const rect = contentRef.current?.getBoundingClientRect()
    if (p && rect && (p.x < rect.left || p.x > rect.right || p.y < rect.top || p.y > rect.bottom)) return []
    return closestCenter(args)
  }, [])
  useEffect(() => {
    const sync = (e: KeyboardEvent) => {
      const on = e.ctrlKey || e.metaKey
      copyRef.current = on
      setCopyMode(on)
    }
    window.addEventListener('keydown', sync)
    window.addEventListener('keyup', sync)
    return () => { window.removeEventListener('keydown', sync); window.removeEventListener('keyup', sync) }
  }, [])

  // 桌面:鼠标移动 5px 触发拖拽;移动端:长按 200ms 触发(短滑动仍可滚动页面)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  )

  // 分类筛选:选父分类时向下汇总(含全部后代)
  const catFilterSet = useMemo(() => {
    if (!categoryFilter) return null
    const childrenOf: Record<string, string[]> = {}
    for (const c of categories) (childrenOf[c.parentId ?? ''] ??= []).push(c.id)
    const set = new Set<string>([categoryFilter])
    const stack = [categoryFilter]
    while (stack.length) { const id = stack.pop()!; for (const ch of childrenOf[id] ?? []) if (!set.has(ch)) { set.add(ch); stack.push(ch) } }
    return set
  }, [categoryFilter, categories])

  // 供侧栏共用的分类匹配(含向下汇总),与日历筛选联动
  const catMatch = useCallback((cid: string | null) => !categoryFilter || (cid != null && !!catFilterSet && catFilterSet.has(cid)), [categoryFilter, catFilterSet])

  const range = useMemo(() => {
    if (view === 'multiyear') {
      return { start: new Date(myStartYear, 0, 1, 0, 0, 0), end: new Date(myStartYear + myYears - 1, 11, 31, 23, 59, 59) }
    }
    if (view === 'year') {
      const y = anchor.getFullYear()
      return { start: new Date(y, 0, 1, 0, 0, 0), end: new Date(y, 11, 31, 23, 59, 59) }
    }
    return getVisibleRange(anchor, view)
  }, [anchor, view, myStartYear, myYears])

  useEffect(() => {
    if (view === 'multiyear' && multiYearMode === 'goal') return // 目标模式用 RoadmapView 自取目标
    getCalendar(range.start.toISOString(), range.end.toISOString()).then(setData).catch(() => {})
  }, [range, view, multiYearMode])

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

  const onResizeBlock = useCallback(async (id: string, durationMin: number) => {
    try { await updateBlock(id, { durationMin }); await reloadAll() } catch { /* */ }
  }, [reloadAll])

  // 批量转块:收集当前视图内可转条目(受分类筛选)
  type ConvItem = { kind: string; id: string; iso: string; title: string; categoryId: string | null; color: string }
  const [batchPending, setBatchPending] = useState<ConvItem[] | null>(null)
  const collectConvertible = useCallback((): ConvItem[] => {
    if (!data) return []
    const colr = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')
    const mc = (cid: string | null) => !categoryFilter || (cid != null && !!catFilterSet && catFilterSet.has(cid))
    const out: ConvItem[] = []
    for (const e of data.events) if (mc(e.categoryId)) out.push({ kind: 'event', id: e.id, iso: e.occurredAt, title: e.title, categoryId: e.categoryId, color: colr(e.categoryId) })
    for (const t of data.todos) if (mc(t.categoryId)) out.push({ kind: 'todo', id: t.id, iso: t.planStart, title: t.title, categoryId: t.categoryId, color: colr(t.categoryId) })
    const seen = new Set<string>()
    for (const r of data.reminderInstances) if (r.iso && r.id && !seen.has(r.id) && mc(r.categoryId)) { seen.add(r.id); out.push({ kind: 'reminder', id: r.id, iso: r.iso, title: r.title, categoryId: r.categoryId, color: colr(r.categoryId) }) }
    return out
  }, [data, categoryFilter, catFilterSet, categoryMap])
  const runBatchConvert = useCallback(async () => {
    const list = batchPending; setBatchPending(null); if (!list) return
    for (const c of list) {
      const d = new Date(c.iso)
      try {
        await createBlock({ title: c.title, recurType: 'weekly', weekdays: String(d.getDay()), startMinute: d.getHours() * 60 + d.getMinutes(), durationMin: 45, categoryId: c.categoryId, color: c.color })
        if (c.kind === 'todo') await deleteTodo(c.id)
        else if (c.kind === 'event') await deleteEvent(c.id)
        else await deleteReminder(c.id)
      } catch { /* */ }
    }
    await reloadAll()
  }, [batchPending, reloadAll])

  // 把待办/事件/一次性提醒转成每周重复的计划块(星期/时间沿用,原条目删除)
  const onConvertToBlock = useCallback(async (item: CalItem) => {
    if (!item.id || !item.iso) return
    const d = new Date(item.iso)
    try {
      await createBlock({ title: item.title, recurType: 'weekly', weekdays: String(d.getDay()), startMinute: d.getHours() * 60 + d.getMinutes(), durationMin: 45, categoryId: item.categoryId ?? null, color: item.color })
      if (item.kind === 'todo') await deleteTodo(item.id)
      else if (item.kind === 'event') await deleteEvent(item.id)
      else if (item.kind === 'reminder') await deleteReminder(item.id)
      await reloadAll()
    } catch { /* */ }
  }, [reloadAll])

  const itemsByDay = useMemo(() => {
    const map: Record<string, CalItem[]> = {}
    // uid 保证同一提醒在多天出现时各实例可拖拽 id 唯一
    const push = (k: string, it: CalItem) => { it.uid = `${k}-${it.kind}-${it.id ?? it.title}-${it.time ?? ''}`; (map[k] ??= []).push(it) }
    const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')
    const show = (kind: Filter) => filter === 'all' || filter === kind
    const matchCat = (cid: string | null) => !categoryFilter || (cid != null && !!catFilterSet && catFilterSet.has(cid))
    if (data) {
      if (show('todo')) for (const t of data.todos) { if (!matchCat(t.categoryId)) continue; const d = new Date(t.planStart); push(dateKey(d), { kind: 'todo', id: t.id, iso: t.planStart, title: t.title, color: color(t.categoryId), done: t.done, hour: d.getHours(), startMinute: d.getHours() * 60 + d.getMinutes(), categoryId: t.categoryId }) }
      if (show('event')) for (const e of data.events) { if (!matchCat(e.categoryId)) continue; const d = new Date(e.occurredAt); push(dateKey(d), { kind: 'event', id: e.id, iso: e.occurredAt, title: e.title, color: color(e.categoryId), hour: d.getHours(), startMinute: d.getHours() * 60 + d.getMinutes(), categoryId: e.categoryId }) }
      if (show('block')) {
        if (view === 'month') {
          // 月视图:按天按分类折叠成一个 chip(简洁)
          const cnt = new Map<string, number>()
          for (const b of data.blockInstances) { if (!matchCat(b.categoryId)) continue; const k = `${b.dateKey}::${b.categoryId ?? ''}`; cnt.set(k, (cnt.get(k) ?? 0) + 1) }
          for (const [k, n] of cnt) {
            const sep = k.indexOf('::'); const dk = k.slice(0, sep); const cid = k.slice(sep + 2) || null
            const catName = cid && categoryMap[cid] ? categoryMap[cid].name : '计划'
            push(dk, { kind: 'block', title: n > 1 ? `${catName} ×${n}` : catName, color: color(cid), categoryId: cid })
          }
        } else {
          for (const b of data.blockInstances) {
            if (!matchCat(b.categoryId)) continue
            push(b.dateKey, { kind: 'block', id: b.blockId, title: b.title, color: b.color || color(b.categoryId), hour: Math.floor(b.startMinute / 60), time: fmtMin(b.startMinute), durationMin: b.durationMin, checkable: b.checkable, done: b.done, categoryId: b.categoryId, recurType: b.recurType, weekdays: b.weekdays, startMinute: b.startMinute, blockDate: b.dateKey })
          }
        }
      }
      if (show('reminder')) for (const r of data.reminderInstances) {
        if (!matchCat(r.categoryId)) continue
        if (r.iso) {
          // 一次性提醒:按客户端本地时区落位(与待办/事件一致),可拖动改期
          const d = new Date(r.iso)
          push(dateKey(d), { kind: 'reminder', id: r.id, iso: r.iso, title: r.title, color: color(r.categoryId), time: format(d, 'HH:mm'), hour: d.getHours(), startMinute: d.getHours() * 60 + d.getMinutes(), categoryId: r.categoryId })
        } else {
          // 周期提醒:cron 墙钟(服务端算好);带 id+cron 可拖动以调整 cron 段
          const [rh, rmin] = r.time.split(':').map(Number)
          push(r.dateKey, { kind: 'reminder', id: r.id, cron: r.cron, title: r.title, color: color(r.categoryId), time: r.time, hour: rh, startMinute: rh * 60 + (rmin || 0), categoryId: r.categoryId })
        }
      }
    }
    return map
  }, [data, view, categoryMap, filter, categoryFilter, catFilterSet])

  // 年视图:按月聚合待办/事件(可拖拽、带日期),并套用筛选
  const monthSummary = useMemo(() => {
    const map: Record<number, CalItem[]> = {}
    const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')
    const show = (kind: Filter) => filter === 'all' || filter === kind
    const matchCat = (cid: string | null) => !categoryFilter || (cid != null && !!catFilterSet && catFilterSet.has(cid))
    if (data && view === 'year') {
      if (show('todo')) for (const t of data.todos) { if (!matchCat(t.categoryId)) continue; const d = new Date(t.planStart); (map[d.getMonth()] ??= []).push({ kind: 'todo', id: t.id, iso: t.planStart, title: t.title, color: color(t.categoryId), done: t.done, dateLabel: format(d, 'M/d'), uid: `year-todo-${t.id}`, categoryId: t.categoryId }) }
      if (show('event')) for (const e of data.events) { if (!matchCat(e.categoryId)) continue; const d = new Date(e.occurredAt); (map[d.getMonth()] ??= []).push({ kind: 'event', id: e.id, iso: e.occurredAt, title: e.title, color: color(e.categoryId), dateLabel: format(d, 'M/d'), uid: `year-event-${e.id}`, categoryId: e.categoryId }) }
      // 提醒:每个提醒每月最多展示一次(避免高频 cron 铺满);带 id+cron/iso 以便拖动
      if (show('reminder')) {
        const seen = new Set<string>()
        for (const r of data.reminderInstances) {
          if (!matchCat(r.categoryId)) continue
          const monthIdx = r.iso ? new Date(r.iso).getMonth() : Number(r.dateKey.split('-')[1]) - 1
          const key = `${r.reminderId}-${monthIdx}`
          if (seen.has(key)) continue
          seen.add(key)
          const dayLabel = r.iso ? format(new Date(r.iso), 'M/d') : `${Number(r.dateKey.split('-')[1])}/${Number(r.dateKey.split('-')[2])}`
          ;(map[monthIdx] ??= []).push({ kind: 'reminder', id: r.id, iso: r.iso, cron: r.cron, title: r.title, color: color(r.categoryId), dateLabel: dayLabel, uid: `year-rem-${r.reminderId}-${monthIdx}`, categoryId: r.categoryId })
        }
      }
      if (show('block')) {
        // 年视图:计划块按分类折叠,每月每分类一个 chip
        const seen = new Set<string>()
        for (const b of data.blockInstances) {
          if (!matchCat(b.categoryId)) continue
          const monthIdx = Number(b.dateKey.split('-')[1]) - 1
          const cid = b.categoryId ?? ''
          const key = `${monthIdx}::${cid}`
          if (seen.has(key)) continue
          seen.add(key)
          const catName = b.categoryId && categoryMap[b.categoryId] ? categoryMap[b.categoryId].name : '计划'
          ;(map[monthIdx] ??= []).push({ kind: 'block', title: catName, color: color(b.categoryId), categoryId: b.categoryId, uid: `year-blkcat-${monthIdx}-${cid}` })
        }
      }
    }
    return map
  }, [data, view, categoryMap, filter, categoryFilter, catFilterSet])

  // 多年·普通模式:按年聚合(提醒每年最多一次),可拖拽
  const yearSummary = useMemo(() => {
    const map: Record<number, CalItem[]> = {}
    const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')
    const show = (kind: Filter) => filter === 'all' || filter === kind
    const matchCat = (cid: string | null) => !categoryFilter || (cid != null && !!catFilterSet && catFilterSet.has(cid))
    if (data && view === 'multiyear' && multiYearMode === 'normal') {
      if (show('todo')) for (const t of data.todos) { if (!matchCat(t.categoryId)) continue; const d = new Date(t.planStart); (map[d.getFullYear()] ??= []).push({ kind: 'todo', id: t.id, iso: t.planStart, title: t.title, color: color(t.categoryId), done: t.done, dateLabel: format(d, 'M/d'), uid: `my-todo-${t.id}`, categoryId: t.categoryId }) }
      if (show('event')) for (const e of data.events) { if (!matchCat(e.categoryId)) continue; const d = new Date(e.occurredAt); (map[d.getFullYear()] ??= []).push({ kind: 'event', id: e.id, iso: e.occurredAt, title: e.title, color: color(e.categoryId), dateLabel: format(d, 'M/d'), uid: `my-event-${e.id}`, categoryId: e.categoryId }) }
      if (show('reminder')) {
        const seen = new Set<string>()
        for (const r of data.reminderInstances) {
          if (!matchCat(r.categoryId)) continue
          const yr = r.iso ? new Date(r.iso).getFullYear() : Number(r.dateKey.split('-')[0])
          const key = `${r.reminderId}-${yr}`
          if (seen.has(key)) continue
          seen.add(key)
          const dayLabel = r.iso ? format(new Date(r.iso), 'M/d') : `${Number(r.dateKey.split('-')[1])}/${Number(r.dateKey.split('-')[2])}`
          ;(map[yr] ??= []).push({ kind: 'reminder', id: r.id, iso: r.iso, cron: r.cron, title: r.title, color: color(r.categoryId), dateLabel: dayLabel, uid: `my-rem-${r.reminderId}-${yr}`, categoryId: r.categoryId })
        }
      }
      if (show('block')) {
        // 多年视图:计划块按分类折叠,每年每分类一个 chip
        const seen = new Set<string>()
        for (const b of data.blockInstances) {
          if (!matchCat(b.categoryId)) continue
          const yr = Number(b.dateKey.split('-')[0])
          const cid = b.categoryId ?? ''
          const key = `${yr}::${cid}`
          if (seen.has(key)) continue
          seen.add(key)
          const catName = b.categoryId && categoryMap[b.categoryId] ? categoryMap[b.categoryId].name : '计划'
          ;(map[yr] ??= []).push({ kind: 'block', title: catName, color: color(b.categoryId), categoryId: b.categoryId, uid: `my-blkcat-${yr}-${cid}` })
        }
      }
    }
    return map
  }, [data, view, multiYearMode, categoryMap, filter, categoryFilter, catFilterSet])

  const go = (dir: -1 | 1) => setAnchor((a) => shiftAnchor(a, view, dir))

  const onDragStart = (e: DragStartEvent) => {
    const drag = e.active.data.current as DragData | undefined
    if (!drag) return
    if (drag.source === 'template' || drag.source === 'blockTpl') setActiveDrag({ label: drag.template.name, color: 'var(--color-accent)' })
    else setActiveDrag({ label: drag.title, color: drag.color })
  }

  const onDragMove = (e: DragMoveEvent) => setDropOutside(e.over == null)

  const onDragEnd = async (e: DragEndEvent) => {
    setActiveDrag(null)
    setDropOutside(false)
    const drag = e.active.data.current as DragData | undefined
    if (!drag) return
    const drop = e.over?.data.current as DropData | undefined
    const copyFlag = copyRef.current
    // 拖到有效落点之外:非复制 → 删除该条目(模板不删)
    if (!drop) {
      if (!copyFlag && drag.source !== 'template' && drag.source !== 'blockTpl') {
        try {
          if (drag.source === 'todo') await deleteTodo(drag.id)
          else if (drag.source === 'event') await deleteEvent(drag.id)
          else if (drag.source === 'block') await deleteBlock(drag.id)
          else await deleteReminder(drag.id) // reminder / reminderCron
          await reloadAll()
        } catch { /* 忽略 */ }
      }
      return
    }
    const targetIso = drop.hour !== undefined ? dayAtHourISO(drop.dateKey, drop.hour) : null
    const copy = copyFlag // 按住 Ctrl/⌘ = 复制(新建),否则移动(改期)
    const inGrid = (view === 'week' || view === 'day') && segMode === 'grid' // 排课网格:任意模板都生成计划块
    try {
      if (drag.source === 'template') {
        const payload = drag.template.payload as { title?: string; categoryId?: string | null; durationMin?: number; color?: string }
        if (inGrid) {
          const [y, m, d] = drop.dateKey.split('-').map(Number)
          await createBlock({ title: payload.title || drag.template.name, recurType: 'weekly', weekdays: String(new Date(y, m - 1, d).getDay()), startMinute: (drop.hour ?? 9) * 60, durationMin: payload.durationMin ?? 45, categoryId: payload.categoryId ?? null, color: payload.color ?? null, templateId: drag.template.id })
        } else {
          const at = targetIso ?? dayAtNineISO(drop.dateKey)
          if (drag.template.type === 'TODO') await createTodo({ title: payload.title || drag.template.name, planStart: at, categoryId: payload.categoryId ?? null })
          else if (drag.template.type === 'EVENT') await createEvent({ title: payload.title || drag.template.name, occurredAt: at, categoryId: payload.categoryId ?? null })
          else return
        }
      } else if (drag.source === 'todo') {
        const planStart = targetIso ?? combineDayTime(drop.dateKey, drag.iso)
        if (copy) await createTodo({ title: drag.title, planStart, categoryId: drag.categoryId })
        else await updateTodo(drag.id, { planStart })
      } else if (drag.source === 'event') {
        const occurredAt = targetIso ?? combineDayTime(drop.dateKey, drag.iso)
        if (copy) await createEvent({ title: drag.title, occurredAt, categoryId: drag.categoryId })
        else await updateEvent(drag.id, { occurredAt })
      } else if (drag.source === 'reminder') {
        const remindAt = targetIso ?? combineDayTime(drop.dateKey, drag.iso)
        if (copy) await createReminder({ title: drag.title, remindAt, categoryId: drag.categoryId })
        else await updateReminder(drag.id, { remindAt })
      } else if (drag.source === 'reminderCron') {
        // 周期提醒:把 cron 的月/日(+时/分)调整到落点
        const cronExpr = adjustCronToDate(drag.cronExpr, drop.dateKey, drop.hour)
        if (copy) await createReminder({ title: drag.title, cronExpr, categoryId: drag.categoryId })
        else await updateReminder(drag.id, { cronExpr })
      } else if (drag.source === 'block') {
        // 重复块:拖到某天(+小时)调整规则
        const patch = blockDropPatch(drag, drop.dateKey, drop.hour)
        if (copy) await createBlock({ title: drag.title, recurType: drag.recurType as BlockDTO['recurType'], categoryId: drag.categoryId, color: drag.color, ...patch })
        else await updateBlock(drag.id, patch)
      } else if (drag.source === 'blockTpl') {
        // 从模板(科目蓝图)排课:在落点生成周重复块
        const p = drag.template.payload as { title?: string; categoryId?: string | null; durationMin?: number; color?: string }
        const [y, m, d] = drop.dateKey.split('-').map(Number)
        await createBlock({
          title: p.title || drag.template.name,
          recurType: 'weekly',
          weekdays: String(new Date(y, m - 1, d).getDay()),
          startMinute: (drop.hour ?? 9) * 60,
          durationMin: p.durationMin ?? 45,
          categoryId: p.categoryId ?? null,
          color: p.color ?? null,
          templateId: drag.template.id,
        })
      }
      await reloadAll()
    } catch { /* 忽略 */ }
  }

  const blockActions = useMemo(() => ({
    edit: (id: string) => setEditingBlock(id),
    toggle: async (id: string, date: string) => { try { await checkBlock(id, date); await reloadAll() } catch { /* */ } },
  }), [reloadAll])

  return (
    <BlockActions.Provider value={blockActions}>
    <DndContext sensors={sensors} collisionDetection={detectCollision} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={onDragEnd} onDragCancel={() => { setActiveDrag(null); setDropOutside(false) }}>
      <div className="relative flex h-full min-h-0">
        {/* 侧边栏:桌面为并排栏,移动端为覆盖抽屉 */}
        {sidebarOpen && (
          <>
            <div className="absolute inset-0 z-10 bg-black/30 md:hidden" onClick={() => setSidebarOpen(false)} />
            <aside className="absolute inset-y-0 left-0 z-20 flex w-60 max-w-[80vw] shrink-0 flex-col border-r border-nd-border bg-nd-surface md:relative md:z-auto md:max-w-none">
              <CalendarSidebar todos={todos} events={events} reminders={reminders} templates={templates} onChanged={reloadAll} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} catMatch={catMatch} />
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
              {view !== 'multiyear' && (
                <>
                  <button onClick={() => go(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" aria-label="上一个"><ChevronLeft size={18} /></button>
                  <button onClick={() => go(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" aria-label="下一个"><ChevronRight size={18} /></button>
                  <button onClick={() => setAnchor(new Date())} className="ml-1 rounded-lg border border-nd-border px-3 py-1.5 text-xs font-medium text-nd-text-secondary hover:bg-nd-hover">今天</button>
                  <h2 className="ml-2 text-sm font-semibold text-nd-text-primary">{formatAnchorTitle(anchor, view)}</h2>
                </>
              )}
              {view === 'multiyear' && (
                <>
                  <button onClick={() => setMyStartYear((y) => y - myYears)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" aria-label="上一段"><ChevronLeft size={18} /></button>
                  <button onClick={() => setMyStartYear((y) => y + myYears)} className="flex h-8 w-8 items-center justify-center rounded-lg text-nd-text-secondary hover:bg-nd-hover" aria-label="下一段"><ChevronRight size={18} /></button>
                  <button onClick={() => setMyStartYear(new Date().getFullYear())} className="ml-1 rounded-lg border border-nd-border px-3 py-1.5 text-xs font-medium text-nd-text-secondary hover:bg-nd-hover">今年起</button>
                  <h2 className="ml-2 text-sm font-semibold text-nd-text-primary">{myStartYear}–{myStartYear + myYears - 1}</h2>
                  <div className="ml-2 flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                    {[3, 5, 10].map((n) => (
                      <button key={n} onClick={() => setMyYears(n)} className={`rounded-md px-2 py-1 text-xs font-medium ${myYears === n ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'}`}>{n}年</button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* 年视图:月/季度切换 */}
              {view === 'year' && (
                <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                  {(['month', 'quarter'] as const).map((m) => (
                    <button key={m} onClick={() => setYearMode(m)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${yearMode === m ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{m === 'month' ? '月' : '季度'}</button>
                  ))}
                </div>
              )}
              {/* 多年视图:目标/普通切换 */}
              {view === 'multiyear' && (
                <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                  {(['goal', 'normal'] as const).map((m) => (
                    <button key={m} onClick={() => setMultiYearMode(m)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${multiYearMode === m ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{m === 'goal' ? '目标' : '普通'}</button>
                  ))}
                </div>
              )}
              {/* 周/日视图:全时段/上下午/时段切换 */}
              {(view === 'week' || view === 'day') && (
                <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                  {(['full', 'ampm', 'segment', 'grid'] as const).map((m) => (
                    <button key={m} onClick={() => setSegMode(m)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${segMode === m ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{m === 'full' ? '全时段' : m === 'ampm' ? '上下午' : m === 'segment' ? '时段' : '排课'}</button>
                  ))}
                </div>
              )}
              {(view === 'week' || view === 'day') && segMode === 'grid' && (
                <button onClick={() => { const l = collectConvertible(); if (l.length) setBatchPending(l) }} className="rounded-lg border border-nd-border px-2.5 py-1 text-xs font-medium text-nd-text-secondary hover:bg-nd-hover" title="把当前视图内的事件/待办/一次性提醒批量转成计划块">批量转块</button>
              )}
              {!(view === 'multiyear' && multiYearMode === 'goal') && (
              <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                {FILTERS.map((f) => (
                  <button key={f.key} onClick={() => setFilter(f.key)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${filter === f.key ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{f.label}</button>
                ))}
              </div>
              )}
              {/* 分类快捷筛选:前 5 个 chip + 其余在下拉 + 管理 */}
              {(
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
              )}
              <div className="flex items-center gap-1 rounded-lg bg-nd-hover p-0.5">
                {VIEW_TABS.map((tab) => (
                  <button key={tab.key} onClick={() => setView(tab.key)} className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${view === tab.key ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary hover:text-nd-text-primary'}`}>{tab.label}</button>
                ))}
              </div>
            </div>
          </div>

          {/* 内容区:占满剩余高度(拖到此区域之外 = 删除) */}
          <div ref={contentRef} className="min-h-0 flex-1 px-3 pb-4 sm:px-5 sm:pb-5">
            {view === 'month' && <MonthGrid anchor={anchor} itemsByDay={itemsByDay} onPickWeek={(d) => { setAnchor(d); setView('week') }} />}
            {view === 'week' && segMode === 'grid' && <ScheduleGrid days={getWeekDays(anchor)} itemsByDay={itemsByDay} onResize={onResizeBlock} onConvert={onConvertToBlock} />}
            {view === 'week' && segMode !== 'grid' && <WeekGrid anchor={anchor} itemsByDay={itemsByDay} onPickDay={(d) => { setAnchor(d); setView('day') }} segMode={segMode} />}
            {view === 'day' && segMode === 'grid' && <ScheduleGrid days={[anchor]} itemsByDay={itemsByDay} onResize={onResizeBlock} onConvert={onConvertToBlock} />}
            {view === 'day' && segMode !== 'grid' && <DayView anchor={anchor} itemsByDay={itemsByDay} segMode={segMode} />}
            {view === 'year' && <YearGrid anchor={anchor} monthSummary={monthSummary} yearMode={yearMode} dragging={!!activeDrag} onPickMonth={(d) => { setAnchor(d); setView('month') }} />}
            {view === 'multiyear' && multiYearMode === 'goal' && <RoadmapView startYear={myStartYear} years={myYears} categoryFilter={categoryFilter} onOpenYear={(y) => { setAnchor(new Date(y, 0, 1)); setView('year') }} />}
            {view === 'multiyear' && multiYearMode === 'normal' && <MultiYearGrid startYear={myStartYear} years={myYears} yearSummary={yearSummary} dragging={!!activeDrag} onOpenYear={(y) => { setAnchor(new Date(y, 0, 1)); setView('year') }} />}
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null} modifiers={[cursorAtLeft]}>
        {activeDrag ? (
          <div className={`inline-flex w-max max-w-[70vw] items-center gap-1.5 rounded-lg border bg-nd-surface px-2 py-1 text-xs text-nd-text-primary shadow-nd-lg ${dropOutside && !copyMode ? 'border-red-500' : 'border-nd-accent'}`}>
            {dropOutside && !copyMode && <span className="shrink-0 rounded bg-red-500 px-1 text-[10px] font-medium text-white">删除</span>}
            {copyMode && <span className="shrink-0 rounded bg-nd-accent px-1 text-[10px] font-medium text-white">复制</span>}
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: activeDrag.color }} />
            <span className="whitespace-nowrap">{activeDrag.label}</span>
          </div>
        ) : null}
      </DragOverlay>

      {showManager && <CategoryManager onClose={() => setShowManager(false)} />}
      {editingBlock && <BlockDialog blockId={editingBlock} onClose={() => setEditingBlock(null)} onSaved={reloadAll} />}
      {batchPending && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setBatchPending(null)}>
          <div className="w-full max-w-xs rounded-xl border border-nd-border bg-nd-surface p-4 shadow-nd-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-2 text-sm font-semibold text-nd-text-primary">批量转为计划块</h3>
            <p className="mb-4 text-xs text-nd-text-secondary">将当前视图内 <span className="font-medium text-nd-text-primary">{batchPending.length}</span> 个 待办/事件/一次性提醒 转成<strong>每周重复</strong>的计划块(星期与时间沿用,默认 45 分,分类保留),原条目会删除。</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setBatchPending(null)} className="rounded-lg px-3 py-1.5 text-xs text-nd-text-secondary hover:bg-nd-hover">取消</button>
              <button onClick={runBatchConvert} className="rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover">确认转换</button>
            </div>
          </div>
        </div>
      )}
    </DndContext>
    </BlockActions.Provider>
  )
}

/* --------- 可拖拽日历条目 --------- */
function ItemChip({ item, inline }: { item: CalItem; inline?: boolean }) {
  const blockActions = useContext(BlockActions)
  const isBlock = item.kind === 'block'
  // 块拖动=改期/调整规则;待办/事件/一次性提醒(iso)=改期;周期提醒(cron)=调整段
  const dragData: DragData | undefined =
    isBlock && item.id
      ? { source: 'block', id: item.id, recurType: item.recurType ?? 'weekly', weekdays: item.weekdays ?? null, title: item.title, color: item.color, categoryId: item.categoryId ?? null }
      : item.id && item.iso
        ? ({ source: item.kind, id: item.id, iso: item.iso, title: item.title, color: item.color, categoryId: item.categoryId ?? null } as DragData)
        : item.id && item.cron
          ? { source: 'reminderCron', id: item.id, cronExpr: item.cron, title: item.title, color: item.color, categoryId: item.categoryId ?? null }
          : undefined
  const draggable = Boolean(dragData)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `cal-${item.uid ?? `${item.kind}-${item.id ?? item.title}`}`,
    data: dragData,
    disabled: !draggable,
  })
  const label = isBlock && item.startMinute !== undefined
    ? `${fmtMin(item.startMinute)}–${fmtMin(item.startMinute + (item.durationMin ?? 60))} ${item.title}`
    : `${item.time ? `${item.time} ` : ''}${item.title}`
  return (
    <div
      ref={setNodeRef}
      {...(draggable ? listeners : {})}
      {...attributes}
      onClick={isBlock && item.id ? () => blockActions?.edit(item.id!) : undefined}
      className={`${inline ? 'inline-flex max-w-[160px]' : 'flex'} items-center gap-1 truncate rounded px-1 py-0.5 text-[10px] leading-tight ${draggable ? 'cursor-grab active:cursor-grabbing' : ''} ${isDragging ? 'opacity-40' : ''}`}
      style={{ backgroundColor: `${item.color}22` }}
    >
      {isBlock && item.checkable && (
        <button
          onClick={(e) => { e.stopPropagation(); if (item.id && item.blockDate) blockActions?.toggle(item.id, item.blockDate) }}
          className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-sm border ${item.done ? 'border-nd-accent bg-nd-accent text-white' : 'border-nd-border'}`}
          aria-label="打卡"
        >
          {item.done && <Check size={8} />}
        </button>
      )}
      {!(isBlock && item.checkable) && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />}
      {item.kind === 'reminder' && <BellRing size={9} className="shrink-0 text-nd-text-tertiary" />}
      {item.dateLabel && <span className="shrink-0 font-medium text-nd-text-tertiary">{item.dateLabel}</span>}
      <span className={`truncate ${item.done ? 'text-nd-text-tertiary line-through' : 'text-nd-text-secondary'}`}>{label}</span>
    </div>
  )
}

function DroppableDay({ dayKey, hour, children, className, style }: { dayKey: string; hour?: number; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${dayKey}${hour !== undefined ? `-h${hour}` : ''}`, data: { dateKey: dayKey, hour } })
  return (
    <div ref={setNodeRef} style={style} className={`${className ?? ''} ${isOver ? 'ring-2 ring-inset ring-nd-accent' : ''}`}>
      {children}
    </div>
  )
}

const GRID_START = 6, GRID_END = 22, HOUR_H = 44

/* ---------------- 排课时间网格(周/日) ---------------- */
function ScheduleGrid({ days, itemsByDay, onResize, onConvert }: { days: Date[]; itemsByDay: Record<string, CalItem[]>; onResize: (id: string, dur: number) => void; onConvert: (item: CalItem) => void }) {
  const hours = Array.from({ length: GRID_END - GRID_START + 1 }, (_, i) => GRID_START + i)
  const bodyH = hours.length * HOUR_H
  return (
    <div className="h-full overflow-auto">
      <div className={days.length > 1 ? 'min-w-[560px]' : ''}>
        <div className="sticky top-0 z-20 flex border-b border-nd-border bg-nd-bg">
          <div className="w-12 shrink-0" />
          {days.map((d, i) => (
            <div key={i} className="flex-1 border-l border-nd-border py-1 text-center text-xs font-medium text-nd-text-secondary">
              {days.length > 1 && <span className="mr-1 text-nd-text-tertiary">{WEEKDAY_LABELS[i]}</span>}
              <span className={isToday(d) ? 'text-nd-accent' : ''}>{format(d, 'M/d')}</span>
            </div>
          ))}
        </div>
        <div className="relative flex" style={{ height: bodyH }}>
          <div className="w-12 shrink-0">
            {hours.map((h) => (
              <div key={h} className="relative border-t border-nd-border-light" style={{ height: HOUR_H }}>
                <span className="absolute -top-1.5 right-1 text-[10px] text-nd-text-tertiary">{h}:00</span>
              </div>
            ))}
          </div>
          {days.map((day, di) => {
            const key = dateKey(day)
            const timed = (itemsByDay[key] ?? []).filter((it) => it.startMinute !== undefined)
            return (
              <div key={di} className="relative flex-1 border-l border-nd-border">
                {hours.map((h) => (
                  <DroppableDay key={h} dayKey={key} hour={h} className="absolute inset-x-0 border-t border-nd-border-light" style={{ top: (h - GRID_START) * HOUR_H, height: HOUR_H }}>
                    <span />
                  </DroppableDay>
                ))}
                {timed.map((b, i) => <ScheduleBlock key={b.uid ?? b.id ?? i} item={b} onResize={onResize} onConvert={onConvert} />)}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ScheduleBlock({ item, onResize, onConvert }: { item: CalItem; onResize: (id: string, dur: number) => void; onConvert: (item: CalItem) => void }) {
  const blockActions = useContext(BlockActions)
  const isBlock = item.kind === 'block'
  const convertible = !isBlock && !!item.id && !!item.iso
  const dragData: DragData | undefined =
    isBlock && item.id
      ? { source: 'block', id: item.id, recurType: item.recurType ?? 'weekly', weekdays: item.weekdays ?? null, title: item.title, color: item.color, categoryId: item.categoryId ?? null }
      : item.id && item.iso
        ? ({ source: item.kind, id: item.id, iso: item.iso, title: item.title, color: item.color, categoryId: item.categoryId ?? null } as DragData)
        : item.id && item.cron
          ? { source: 'reminderCron', id: item.id, cronExpr: item.cron, title: item.title, color: item.color, categoryId: item.categoryId ?? null }
          : undefined
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `grid-${item.uid ?? item.id}`, data: dragData, disabled: !dragData })
  const [resize, setResize] = useState<number | null>(null)
  const dur = isBlock ? (resize ?? item.durationMin ?? 60) : 30
  const top = ((item.startMinute! - GRID_START * 60) / 60) * HOUR_H
  const height = Math.max(14, (dur / 60) * HOUR_H)
  const onResizeDown = (e: React.PointerEvent) => {
    e.stopPropagation(); e.preventDefault()
    const y0 = e.clientY, d0 = item.durationMin ?? 60
    let cancelled = false
    const calc = (ev: PointerEvent) => Math.max(15, Math.round((d0 + ((ev.clientY - y0) / HOUR_H) * 60) / 15) * 15)
    const cleanup = () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
      document.removeEventListener('pointercancel', cancel)
      document.removeEventListener('keydown', onKey)
    }
    const move = (ev: PointerEvent) => { if (!cancelled) setResize(calc(ev)) }
    const up = (ev: PointerEvent) => { cleanup(); if (cancelled) return; const v = calc(ev); setResize(null); if (item.id && v !== d0) onResize(item.id, v); else setResize(null) }
    const cancel = () => { cancelled = true; cleanup(); setResize(null) } // 取消:还原原高度,不保存
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') cancel() }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', up)
    document.addEventListener('pointercancel', cancel)
    document.addEventListener('keydown', onKey)
  }
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} onClick={isBlock ? () => item.id && blockActions?.edit(item.id) : undefined} className={`group absolute inset-x-0.5 z-10 overflow-hidden rounded ${dragData ? 'cursor-grab active:cursor-grabbing' : ''} ${isDragging ? 'opacity-40' : ''}`} style={{ top, height, backgroundColor: `${item.color}2e`, borderLeft: `2px solid ${item.color}` }}>
      <div className="truncate px-1 py-0.5 text-[10px] leading-tight text-nd-text-primary">{item.done ? '✓ ' : ''}{fmtMin(item.startMinute!)} {item.title}</div>
      {convertible && (
        <button onClick={(e) => { e.stopPropagation(); onConvert(item) }} className="absolute right-0.5 top-0.5 rounded bg-nd-surface px-1 text-[9px] text-nd-accent opacity-0 shadow-nd-sm group-hover:opacity-100" title="转为计划块(可调时长/重复)">⇄块</button>
      )}
      {isBlock && <div onPointerDown={onResizeDown} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" title="拖动改时长" />}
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
              <div className="flex min-h-0 flex-1 flex-wrap content-start gap-1 overflow-y-auto">
                {items.map((it, idx) => <ItemChip key={idx} item={it} inline />)}
              </div>
            </DroppableDay>
          )
        })}
      </div>
    </div>
  )
}

/* --------- 共享:一天的时间段(全时段小时槽 / 仅时段块) --------- */
function DaySegments({ dayKey, items, orientation, segMode }: { dayKey: string; items: CalItem[]; orientation: 'row' | 'stack'; segMode: 'full' | 'segment' | 'ampm' | 'grid' }) {
  const byHour = (h: number) => items.filter((it) => (it.hour ?? 9) === h)
  const inSeg = (hours: number[]) => items.filter((it) => hours.includes(it.hour ?? 9))
  const compact = orientation === 'stack'
  const asBlock = segMode === 'segment'
  const segs = segMode === 'ampm' ? DAY_SEGMENTS.slice(0, 2) : DAY_SEGMENTS // ampm:仅上午+下午
  const outer = orientation === 'row'
    ? (segMode === 'ampm'
        ? 'grid h-full grid-cols-2 gap-3'
        : 'grid h-full grid-cols-2 grid-rows-2 gap-3 lg:grid-cols-4 lg:grid-rows-1')
    : 'flex h-full min-h-0 flex-col gap-1'
  return (
    <div className={outer}>
      {segs.map((seg) => (
        <div key={seg.label} className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-nd-border bg-nd-surface">
          <div className={`shrink-0 border-b border-nd-border font-semibold text-nd-text-primary ${compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-3 py-2 text-xs'}`}>{seg.label}</div>
          {asBlock ? (
            <DroppableDay dayKey={dayKey} hour={seg.def} className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5">
              {inSeg(seg.hours).map((it, idx) => <ItemChip key={idx} item={it} />)}
            </DroppableDay>
          ) : (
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
          )}
        </div>
      ))}
    </div>
  )
}

/* ---------------- 周视图(每天复用日视图时间段结构) ---------------- */
function WeekGrid({ anchor, itemsByDay, onPickDay, segMode }: { anchor: Date; itemsByDay: Record<string, CalItem[]>; onPickDay: (d: Date) => void; segMode: 'full' | 'segment' | 'ampm' | 'grid' }) {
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
              <DaySegments dayKey={key} items={items} orientation="stack" segMode={segMode} />
            </div>
          </div>
        )
      })}
    </div>
    </div>
  )
}

/* ---------------- 日视图(时间段 + 小时槽,小时均分高度) ---------------- */
function DayView({ anchor, itemsByDay, segMode }: { anchor: Date; itemsByDay: Record<string, CalItem[]>; segMode: 'full' | 'segment' | 'ampm' | 'grid' }) {
  const key = dateKey(anchor)
  const items = itemsByDay[key] ?? []
  return <DaySegments dayKey={key} items={items} orientation="row" segMode={segMode} />
}

/* ---------------- 年视图(月 / 季度) ---------------- */
function YearGrid({ anchor, monthSummary, yearMode, dragging, onPickMonth }: { anchor: Date; monthSummary: Record<number, CalItem[]>; yearMode: 'month' | 'quarter'; dragging: boolean; onPickMonth: (d: Date) => void }) {
  const months = getYearMonths(anchor)
  if (yearMode === 'quarter') {
    return (
      <div className="grid h-full auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((q) => {
          const mIdx = [q * 3, q * 3 + 1, q * 3 + 2]
          const items = mIdx.flatMap((mi) => monthSummary[mi] ?? [])
          return <QuarterCard key={q} quarter={q} months={mIdx.map((mi) => months[mi])} items={items} dragging={dragging} onOpen={() => onPickMonth(months[q * 3])} />
        })}
      </div>
    )
  }
  return (
    <div className="grid h-full auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {months.map((m, idx) => (
        <MonthCard key={idx} month={m} monthIndex={idx} items={monthSummary[idx] ?? []} dragging={dragging} onOpen={() => onPickMonth(m)} />
      ))}
    </div>
  )
}

function QuarterCard({ quarter, months, items, dragging, onOpen }: { quarter: number; months: Date[]; items: CalItem[]; dragging: boolean; onOpen: () => void }) {
  return (
    <div onDoubleClick={onOpen} title="双击进入该季度首月" className="flex min-h-0 cursor-pointer flex-col rounded-xl border border-nd-border bg-nd-surface p-2.5">
      <div className="mb-1.5 flex shrink-0 items-center justify-between">
        <span className="text-xs font-semibold text-nd-text-primary">Q{quarter + 1} · {quarter * 3 + 1}–{quarter * 3 + 3} 月</span>
        {items.length > 0 && <span className="rounded-full bg-nd-accent-muted px-1.5 text-[10px] text-nd-accent">{items.length}</span>}
      </div>
      <div className="relative min-h-0 flex-1">
        <div className="flex h-full flex-wrap content-start gap-1 overflow-y-auto">
          {items.length === 0 ? (
            <p className="w-full pt-2 text-center text-[11px] text-nd-text-tertiary">无安排</p>
          ) : (
            items.map((it, idx) => <ItemChip key={idx} item={it} inline />)
          )}
        </div>
        {dragging && (
          <div className="absolute inset-0 z-10 grid grid-cols-3 gap-1 rounded-md bg-nd-surface p-0.5">
            {months.map((m, i) => <MonthDayGrid key={i} month={m} />)}
          </div>
        )}
      </div>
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
        <div className="flex h-full flex-wrap content-start gap-1 overflow-y-auto">
          {items.length === 0 ? (
            <p className="w-full pt-2 text-center text-[11px] text-nd-text-tertiary">无安排</p>
          ) : (
            items.map((it, idx) => <ItemChip key={idx} item={it} inline />)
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

/* ---------------- 多年·普通模式(年卡片) ---------------- */
function MultiYearGrid({ startYear, years, yearSummary, dragging, onOpenYear }: { startYear: number; years: number; yearSummary: Record<number, CalItem[]>; dragging: boolean; onOpenYear: (y: number) => void }) {
  const yearList = Array.from({ length: years }, (_, i) => startYear + i)
  return (
    <div className="grid h-full auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {yearList.map((y) => (
        <YearCard key={y} year={y} items={yearSummary[y] ?? []} dragging={dragging} onOpen={() => onOpenYear(y)} />
      ))}
    </div>
  )
}

function YearCard({ year, items, dragging, onOpen }: { year: number; items: CalItem[]; dragging: boolean; onOpen: () => void }) {
  return (
    <div onDoubleClick={onOpen} title="双击进入该年" className="flex min-h-0 cursor-pointer flex-col rounded-xl border border-nd-border bg-nd-surface p-2.5">
      <div className="mb-1.5 flex shrink-0 items-center justify-between">
        <span className="text-sm font-semibold text-nd-text-primary">{year}</span>
        {items.length > 0 && <span className="rounded-full bg-nd-accent-muted px-1.5 text-[10px] text-nd-accent">{items.length}</span>}
      </div>
      <div className="relative min-h-0 flex-1">
        <div className="flex h-full flex-wrap content-start gap-1 overflow-y-auto">
          {items.length === 0 ? (
            <p className="w-full pt-2 text-center text-[11px] text-nd-text-tertiary">无安排</p>
          ) : (
            items.map((it, idx) => <ItemChip key={idx} item={it} inline />)
          )}
        </div>
        {dragging && (
          <div className="absolute inset-0 z-10 grid grid-cols-4 grid-rows-3 gap-1 rounded-md bg-nd-surface p-1">
            {Array.from({ length: 12 }, (_, m) => {
              const key = `${year}-${String(m + 1).padStart(2, '0')}-01`
              return (
                <DroppableDay key={m} dayKey={key} className="flex items-center justify-center rounded bg-nd-bg text-[10px] text-nd-text-secondary hover:bg-nd-hover">
                  {m + 1}月
                </DroppableDay>
              )
            })}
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
