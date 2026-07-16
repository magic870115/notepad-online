import type { TemplateDTO } from '../api'

// 拖拽负载:模板(拖入=新建)、待办/事件(拖动=改期)
// title/color 供 DragOverlay 悬浮预览显示
export type DragData =
  | { source: 'template'; template: TemplateDTO }
  | { source: 'todo'; id: string; iso: string; title: string; color: string; categoryId: string | null }
  | { source: 'event'; id: string; iso: string; title: string; color: string; categoryId: string | null }
  | { source: 'reminder'; id: string; iso: string; title: string; color: string; categoryId: string | null }
  | { source: 'reminderCron'; id: string; cronExpr: string; title: string; color: string; categoryId: string | null }

export type DropData = { dateKey: string; hour?: number }

/** 用目标日期键 + 原时间戳的时分,组合出新的 ISO(仅改期不改时刻) */
export function combineDayTime(dateKey: string, originalIso: string): string {
  const orig = new Date(originalIso)
  const [y, m, d] = dateKey.split('-').map(Number)
  const next = new Date(orig)
  next.setFullYear(y, m - 1, d)
  return next.toISOString()
}

/** 落到某天的指定整点 */
export function dayAtHourISO(dateKey: string, hour: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d, hour, 0, 0).toISOString()
}

/** 默认落点时刻:某天 09:00 本地时间 */
export function dayAtNineISO(dateKey: string): string {
  return new Date(`${dateKey}T09:00:00`).toISOString()
}
