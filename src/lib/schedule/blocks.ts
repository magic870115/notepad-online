// 重复块在时间区间内的展开(服务端用)

interface BlockLike {
  id: string
  title: string
  recurType: string
  startAt: Date | null
  weekdays: string | null
  dayOfMonth: number | null
  startMinute: number | null
  durationMin: number
  checkable: boolean
  color: string | null
  categoryId: string | null
  category?: { activeStart: Date | null; activeEnd: Date | null } | null
  completions?: { date: string }[]
}

export interface BlockInstance {
  blockId: string
  title: string
  categoryId: string | null
  color: string | null
  dateKey: string
  startMinute: number
  durationMin: number
  checkable: boolean
  done: boolean
  recurType: string
  weekdays: string | null
}

function dk(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 枚举一个块在 [from,to] 内的全部出现(受分类有效期裁剪) */
export function expandBlock(block: BlockLike, from: Date, to: Date): BlockInstance[] {
  // 有效期裁剪
  const aStart = block.category?.activeStart ?? null
  const aEnd = block.category?.activeEnd ?? null
  const lo = new Date(Math.max(from.getTime(), aStart ? aStart.getTime() : from.getTime()))
  const hi = new Date(Math.min(to.getTime(), aEnd ? aEnd.getTime() : to.getTime()))
  if (lo > hi) return []

  const done = new Set((block.completions ?? []).map((c) => c.date))
  const mk = (d: Date): BlockInstance => {
    const key = dk(d)
    return {
      blockId: block.id, title: block.title, categoryId: block.categoryId, color: block.color,
      dateKey: key, startMinute: block.startMinute ?? 540, durationMin: block.durationMin,
      checkable: block.checkable, done: done.has(key), recurType: block.recurType, weekdays: block.weekdays,
    }
  }

  if (block.recurType === 'once') {
    if (!block.startAt) return []
    if (block.startAt < lo || block.startAt > hi) return []
    return [mk(block.startAt)]
  }

  const out: BlockInstance[] = []
  const cur = new Date(lo); cur.setHours(0, 0, 0, 0)
  const end = new Date(hi)
  let guard = 0
  if (block.recurType === 'weekly') {
    const set = new Set((block.weekdays ?? '').split(',').map((s) => parseInt(s, 10)).filter((n) => !isNaN(n)))
    if (set.size === 0) return []
    while (cur <= end && guard++ < 500) {
      if (set.has(cur.getDay())) out.push(mk(cur))
      cur.setDate(cur.getDate() + 1)
    }
  } else if (block.recurType === 'monthly') {
    const dom = block.dayOfMonth ?? 1
    while (cur <= end && guard++ < 400) {
      if (cur.getDate() === dom) out.push(mk(cur))
      cur.setDate(cur.getDate() + 1)
    }
  }
  return out
}
