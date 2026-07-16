import { CronExpressionParser } from 'cron-parser'
import cronstrue from 'cronstrue'
import 'cronstrue/locales/zh_CN'

// 默认时区:与国内业务一致。cron-parser 在指定 tz 时,
// toDate() 返回的 UTC 字段即为该时区的墙钟时间。
const DEFAULT_TZ = 'Asia/Shanghai'

/** 校验 cron 表达式是否合法 */
export function isValidCron(expr: string): boolean {
  try {
    CronExpressionParser.parse(expr, { tz: DEFAULT_TZ })
    return true
  } catch {
    return false
  }
}

/** 计算未来 N 次触发时间(返回 JS Date,UTC 字段=目标时区墙钟) */
export function computeNextRuns(expr: string, count = 5, from?: Date): Date[] {
  const it = CronExpressionParser.parse(expr, {
    tz: DEFAULT_TZ,
    ...(from ? { currentDate: from } : {}),
  })
  const out: Date[] = []
  for (let i = 0; i < count; i++) out.push(it.next().toDate())
  return out
}

/** 计算 [from, to] 区间内的全部触发时间(用于日历叠加,上限保护 500 条) */
export function computeRunsInRange(expr: string, from: Date, to: Date): Date[] {
  const it = CronExpressionParser.parse(expr, {
    tz: DEFAULT_TZ,
    currentDate: from,
    endDate: to,
  })
  const out: Date[] = []
  try {
    while (out.length < 500) {
      const next = it.next()
      out.push(next.toDate())
    }
  } catch {
    // 到达 endDate,parser 抛出即结束
  }
  return out
}

/** cron → 人话描述(中文) */
export function describeCron(expr: string): string {
  try {
    return cronstrue.toString(expr, { locale: 'zh_CN', use24HourTimeFormat: true })
  } catch {
    return '无效的表达式'
  }
}

// cron-parser 的 toDate() 返回真实 UTC 瞬间,需按目标时区取墙钟字段
function partsInTz(d: Date): { y: string; mo: string; da: string; h: string; mi: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: DEFAULT_TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d)
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return { y: g('year'), mo: g('month'), da: g('day'), h: g('hour'), mi: g('minute') }
}

/** 将 computeNextRuns 返回的 Date 按目标时区格式化为墙钟字符串 */
export function formatRun(d: Date): string {
  const { y, mo, da, h, mi } = partsInTz(d)
  return `${y}-${mo}-${da} ${h}:${mi}`
}

/** cron 触发时刻在目标时区的日期键与时间(供日历叠加) */
export function runDateKeyTime(d: Date): { dateKey: string; time: string } {
  const { y, mo, da, h, mi } = partsInTz(d)
  return { dateKey: `${y}-${mo}-${da}`, time: `${h}:${mi}` }
}

/**
 * 把 cron 表达式的「月/日(+时/分)」段调整到目标日期。
 * 用于把周期提醒拖到某天:月=目标月、日=目标日、周=*;
 * 若指定 hour 则同时设时=hour、分=0(拖到日视图某个整点槽)。
 */
export function adjustCronToDate(expr: string, dateKey: string, hour?: number): string {
  const [, mo, da] = dateKey.split('-').map(Number)
  const parts = expr.trim().split(/\s+/)
  const hasSeconds = parts.length === 6
  const arr = hasSeconds ? parts.slice() : ['0', ...parts] // 统一为 [秒,分,时,日,月,周]
  arr[3] = String(da)   // 日
  arr[4] = String(mo)   // 月
  arr[5] = '*'          // 周(钉死具体日期,周设为 *)
  if (hour !== undefined) {
    arr[2] = String(hour) // 时
    arr[1] = '0'          // 分
    arr[0] = '0'          // 秒
  }
  return (hasSeconds ? arr : arr.slice(1)).join(' ')
}
