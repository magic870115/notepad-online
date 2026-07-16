import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  addWeeks,
  addDays,
  addYears,
  format,
  isSameMonth,
  isSameDay,
  isToday,
} from 'date-fns'

// 周一为一周起始(weekStartsOn: 1),与中文常见业务日历一致
const WEEK_OPTS = { weekStartsOn: 1 as const }

export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']

/** 月视图 6×7 网格(含前后月补齐) */
export function getMonthMatrix(anchor: Date): Date[][] {
  const gridStart = startOfWeek(startOfMonth(anchor), WEEK_OPTS)
  const gridEnd = endOfWeek(endOfMonth(anchor), WEEK_OPTS)
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })
  const weeks: Date[][] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  return weeks
}

/** 周视图:当前周的 7 天 */
export function getWeekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor, WEEK_OPTS)
  return eachDayOfInterval({ start, end: endOfWeek(anchor, WEEK_OPTS) })
}

/** 年视图:12 个月的锚点日期 */
export function getYearMonths(anchor: Date): Date[] {
  const year = anchor.getFullYear()
  return Array.from({ length: 12 }, (_, m) => new Date(year, m, 1))
}

/** 按视图类型平移锚点 */
export function shiftAnchor(
  anchor: Date,
  view: 'multiyear' | 'year' | 'month' | 'week' | 'day',
  dir: -1 | 1
): Date {
  switch (view) {
    case 'multiyear':
    case 'year':
      return addYears(anchor, dir)
    case 'month':
      return addMonths(anchor, dir)
    case 'week':
      return addWeeks(anchor, dir)
    case 'day':
      return addDays(anchor, dir)
  }
}

/** 标题栏文案 */
export function formatAnchorTitle(
  anchor: Date,
  view: 'multiyear' | 'year' | 'month' | 'week' | 'day'
): string {
  switch (view) {
    case 'multiyear':
      return '多年规划'
    case 'year':
      return `${anchor.getFullYear()} 年`
    case 'month':
      return format(anchor, 'yyyy 年 M 月')
    case 'week': {
      const [start, end] = [getWeekDays(anchor)[0], getWeekDays(anchor)[6]]
      return `${format(start, 'M月d日')} – ${format(end, 'M月d日')}`
    }
    case 'day':
      return format(anchor, 'yyyy 年 M 月 d 日')
  }
}

/** 本地日期键 yyyy-MM-dd */
export function dateKey(d: Date): string {
  return format(d, 'yyyy-MM-dd')
}

/** 某视图当前可见的时间区间(用于拉取日历数据) */
export function getVisibleRange(
  anchor: Date,
  view: 'year' | 'month' | 'week' | 'day'
): { start: Date; end: Date } {
  if (view === 'day') {
    const start = new Date(anchor); start.setHours(0, 0, 0, 0)
    const end = new Date(anchor); end.setHours(23, 59, 59, 999)
    return { start, end }
  }
  if (view === 'week') {
    const days = getWeekDays(anchor)
    const start = new Date(days[0]); start.setHours(0, 0, 0, 0)
    const end = new Date(days[6]); end.setHours(23, 59, 59, 999)
    return { start, end }
  }
  // month(用整个网格范围)
  const weeks = getMonthMatrix(anchor)
  const first = weeks[0][0]
  const last = weeks[weeks.length - 1][6]
  const start = new Date(first); start.setHours(0, 0, 0, 0)
  const end = new Date(last); end.setHours(23, 59, 59, 999)
  return { start, end }
}

export { isSameMonth, isSameDay, isToday, format }
