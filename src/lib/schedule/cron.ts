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

/** 将 computeNextRuns 返回的 Date 格式化为墙钟字符串 */
export function formatRun(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`
}
