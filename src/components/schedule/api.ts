// 日程模块客户端 API 封装 + DTO 类型(日期为 ISO 字符串)

export interface CategoryDTO {
  id: string
  name: string
  color: string
  sortOrder: number
  parentId: string | null
  activeStart: string | null
  activeEnd: string | null
  cadence: 'week' | 'month' | null
  createdAt: string
}

export interface BlockDTO {
  id: string
  title: string
  recurType: 'once' | 'weekly' | 'monthly'
  startAt: string | null
  weekdays: string | null
  dayOfMonth: number | null
  startMinute: number | null
  durationMin: number
  checkable: boolean
  color: string | null
  categoryId: string | null
  templateId: string | null
  sortOrder: number
  completions?: { date: string }[]
  createdAt: string
  updatedAt: string
}

export interface TodoDTO {
  id: string
  title: string
  categoryId: string | null
  planStart: string
  planEnd: string | null
  done: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface EventDTO {
  id: string
  title: string
  occurredAt: string
  log: string | null
  categoryId: string | null
  createdAt: string
}

export interface ReminderDTO {
  id: string
  title: string
  cronExpr: string | null
  remindAt: string | null
  enabled: boolean
  categoryId: string | null
  webhookUrl: string | null
  createdAt: string
  updatedAt: string
}

export type TemplateType = 'TODO' | 'REMINDER' | 'EVENT' | 'BLOCK'

export interface TemplateDTO {
  id: string
  type: TemplateType
  name: string
  payload: Record<string, unknown>
  createdAt: string
}

export interface GoalDTO {
  id: string
  title: string
  startAt: string
  endAt: string
  isMilestone: boolean
  progress: number
  categoryId: string | null
  parentId: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface CalendarData {
  todos: TodoDTO[]
  events: EventDTO[]
  reminderInstances: { reminderId: string; title: string; categoryId: string | null; dateKey: string; time: string; id?: string; iso?: string; cron?: string }[]
  blockInstances: { blockId: string; title: string; categoryId: string | null; color: string | null; dateKey: string; startMinute: number; durationMin: number; checkable: boolean; done: boolean; recurType: string; weekdays: string | null }[]
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  })
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}))
    throw new Error(msg?.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

// Categories
export const listCategories = () => req<{ categories: CategoryDTO[] }>('/api/schedule/categories').then((r) => r.categories)
type CategoryInput = { name?: string; color?: string; parentId?: string | null; activeStart?: string | null; activeEnd?: string | null; cadence?: 'week' | 'month' | null }
export const createCategory = (data: CategoryInput & { name: string }) =>
  req<{ category: CategoryDTO }>('/api/schedule/categories', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.category)
export const updateCategory = (id: string, data: CategoryInput) =>
  req(`/api/schedule/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
export const deleteCategory = (id: string) => req(`/api/schedule/categories/${id}`, { method: 'DELETE' })
export const reorderCategories = (ids: string[]) =>
  req('/api/schedule/categories/reorder', { method: 'POST', body: JSON.stringify({ ids }) })

// Todos
export const listTodos = (q?: { from?: string; to?: string; categoryId?: string }) => {
  const p = new URLSearchParams(q as Record<string, string>).toString()
  return req<{ todos: TodoDTO[] }>(`/api/schedule/todos${p ? `?${p}` : ''}`).then((r) => r.todos)
}
export const createTodo = (data: Partial<TodoDTO> & { title: string; planStart: string }) =>
  req<{ todo: TodoDTO }>('/api/schedule/todos', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.todo)
export const updateTodo = (id: string, data: Partial<TodoDTO>) =>
  req<{ todo: TodoDTO }>(`/api/schedule/todos/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then((r) => r.todo)
export const deleteTodo = (id: string) => req(`/api/schedule/todos/${id}`, { method: 'DELETE' })

// Events
export const listEvents = (q?: { from?: string; to?: string; categoryId?: string }) => {
  const p = new URLSearchParams(q as Record<string, string>).toString()
  return req<{ events: EventDTO[] }>(`/api/schedule/events${p ? `?${p}` : ''}`).then((r) => r.events)
}
export const createEvent = (data: { title: string; occurredAt?: string; log?: string; categoryId?: string | null }) =>
  req<{ event: EventDTO }>('/api/schedule/events', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.event)
export const updateEvent = (id: string, data: Partial<EventDTO>) =>
  req<{ event: EventDTO }>(`/api/schedule/events/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then((r) => r.event)
export const deleteEvent = (id: string) => req(`/api/schedule/events/${id}`, { method: 'DELETE' })

// Reminders
export const listReminders = () => req<{ reminders: ReminderDTO[] }>('/api/schedule/reminders').then((r) => r.reminders)
export const createReminder = (data: { title: string; cronExpr?: string | null; remindAt?: string | null; enabled?: boolean; categoryId?: string | null; webhookUrl?: string | null }) =>
  req<{ reminder: ReminderDTO }>('/api/schedule/reminders', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.reminder)
export const updateReminder = (id: string, data: Partial<ReminderDTO>) =>
  req<{ reminder: ReminderDTO }>(`/api/schedule/reminders/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then((r) => r.reminder)
export const deleteReminder = (id: string) => req(`/api/schedule/reminders/${id}`, { method: 'DELETE' })
export const triggerReminder = (id: string) => req(`/api/schedule/reminders/${id}/trigger`, { method: 'POST' })

// Templates
export const listTemplates = (type?: TemplateType) =>
  req<{ templates: TemplateDTO[] }>(`/api/schedule/templates${type ? `?type=${type}` : ''}`).then((r) => r.templates)
export const createTemplate = (data: { type: TemplateType; name: string; payload: Record<string, unknown> }) =>
  req<{ template: TemplateDTO }>('/api/schedule/templates', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.template)
export const updateTemplate = (id: string, data: { name?: string; payload?: Record<string, unknown> }) =>
  req<{ template: TemplateDTO }>(`/api/schedule/templates/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then((r) => r.template)
export const deleteTemplate = (id: string) => req(`/api/schedule/templates/${id}`, { method: 'DELETE' })

// Calendar
export const getCalendar = (from: string, to: string) =>
  req<CalendarData>(`/api/schedule/calendar?from=${from}&to=${to}`)

// Goals
export const listGoals = (q?: { from?: string; to?: string }) => {
  const p = new URLSearchParams(q as Record<string, string>).toString()
  return req<{ goals: GoalDTO[] }>(`/api/schedule/goals${p ? `?${p}` : ''}`).then((r) => r.goals)
}
export const createGoal = (data: { title: string; startAt: string; endAt?: string; isMilestone?: boolean; progress?: number; categoryId?: string | null; parentId?: string | null }) =>
  req<{ goal: GoalDTO }>('/api/schedule/goals', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.goal)
export const updateGoal = (id: string, data: Partial<GoalDTO>) =>
  req<{ goal: GoalDTO }>(`/api/schedule/goals/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then((r) => r.goal)
export const deleteGoal = (id: string) => req(`/api/schedule/goals/${id}`, { method: 'DELETE' })

// Blocks(重复块)
export const listBlocks = (categoryId?: string) =>
  req<{ blocks: BlockDTO[] }>(`/api/schedule/blocks${categoryId ? `?categoryId=${categoryId}` : ''}`).then((r) => r.blocks)
export const createBlock = (data: Partial<BlockDTO> & { title: string; recurType: BlockDTO['recurType'] }) =>
  req<{ block: BlockDTO }>('/api/schedule/blocks', { method: 'POST', body: JSON.stringify(data) }).then((r) => r.block)
export const updateBlock = (id: string, data: Partial<BlockDTO>) =>
  req<{ block: BlockDTO }>(`/api/schedule/blocks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then((r) => r.block)
export const deleteBlock = (id: string) => req(`/api/schedule/blocks/${id}`, { method: 'DELETE' })
export const checkBlock = (id: string, date: string) =>
  req<{ done: boolean }>(`/api/schedule/blocks/${id}/check`, { method: 'POST', body: JSON.stringify({ date }) })
