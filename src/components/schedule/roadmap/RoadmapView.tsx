"use client"

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, Flag } from 'lucide-react'
import { listGoals, type GoalDTO } from '../api'
import { useSchedule } from '../ScheduleContext'
import GoalDialog from './GoalDialog'

const ROW_H = 30

export default function RoadmapView({ startYear, years, categoryFilter, onOpenYear }: { startYear: number; years: number; categoryFilter: string | null; onOpenYear: (year: number) => void }) {
  const { categories, categoryMap } = useSchedule()
  const [goals, setGoals] = useState<GoalDTO[]>([])
  const [editing, setEditing] = useState<GoalDTO | 'new' | null>(null)
  const [now] = useState(() => Date.now())

  const rangeStart = useMemo(() => new Date(startYear, 0, 1).getTime(), [startYear])
  const rangeEnd = useMemo(() => new Date(startYear + years, 0, 1).getTime(), [startYear, years])

  const reload = useCallback(() => {
    listGoals({ from: new Date(rangeStart).toISOString(), to: new Date(rangeEnd).toISOString() }).then(setGoals).catch(() => {})
  }, [rangeStart, rangeEnd])
  useEffect(() => { reload() }, [reload])

  const frac = (iso: string) => {
    const t = new Date(iso).getTime()
    return Math.max(0, Math.min(1, (t - rangeStart) / (rangeEnd - rangeStart)))
  }
  const color = (cid: string | null) => (cid && categoryMap[cid] ? categoryMap[cid].color : 'var(--color-accent)')

  // 按分类分泳道,泳道内做行打包(不重叠的目标同一行)
  const lanes = useMemo(() => {
    const byCat = new Map<string | null, GoalDTO[]>()
    for (const g of goals) {
      if (categoryFilter && g.categoryId !== categoryFilter) continue
      const k = g.categoryId ?? null
      if (!byCat.has(k)) byCat.set(k, [])
      byCat.get(k)!.push(g)
    }
    const order: (string | null)[] = [...categories.map((c) => c.id), null]
    const result: { catId: string | null; name: string; rows: GoalDTO[][] }[] = []
    for (const catId of order) {
      const list = byCat.get(catId)
      if (!list || list.length === 0) continue
      const sorted = [...list].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
      const rows: GoalDTO[][] = []
      for (const g of sorted) {
        const gs = new Date(g.startAt).getTime()
        let placed = false
        for (const row of rows) {
          if (new Date(row[row.length - 1].endAt).getTime() <= gs) { row.push(g); placed = true; break }
        }
        if (!placed) rows.push([g])
      }
      result.push({ catId, name: catId ? (categoryMap[catId]?.name ?? '分类') : '未分类', rows })
    }
    return result
  }, [goals, categories, categoryMap, categoryFilter])

  const yearCols = Array.from({ length: years }, (_, i) => startYear + i)
  const nowInRange = now >= rangeStart && now < rangeEnd
  const nowFrac = (now - rangeStart) / (rangeEnd - rangeStart)

  return (
    <div className="flex h-full flex-col">
      {/* 新建目标 */}
      <div className="flex justify-end px-1 py-1.5">
        <button onClick={() => setEditing('new')} className="flex items-center gap-1.5 rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover">
          <Plus size={14} /> 新建目标
        </button>
      </div>

      {/* 年份表头 */}
      <div className="flex border-y border-nd-border">
        <div className="w-20 shrink-0" />
        <div className="relative flex flex-1">
          {yearCols.map((y) => (
            <button key={y} onClick={() => onOpenYear(y)} className="flex-1 border-l border-nd-border py-1.5 text-center text-xs font-medium text-nd-text-secondary hover:bg-nd-hover" title="进入该年">
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* 泳道 + 目标条 */}
      <div className="min-h-0 flex-1 overflow-auto">
        {lanes.length === 0 ? (
          <p className="py-16 text-center text-sm text-nd-text-tertiary">还没有目标,点右上角「新建目标」开始规划</p>
        ) : (
          lanes.map((lane) => (
            <div key={lane.catId ?? 'none'} className="flex border-b border-nd-border-light">
              <div className="flex w-20 shrink-0 items-center px-2 py-2 text-xs font-medium text-nd-text-primary">{lane.name}</div>
              <div className="relative flex-1" style={{ height: lane.rows.length * ROW_H + 8 }}>
                {/* 年份网格线 */}
                {yearCols.map((_, i) => (
                  <div key={i} className="absolute top-0 bottom-0 border-l border-nd-border-light" style={{ left: `${(i / years) * 100}%` }} />
                ))}
                {nowInRange && <div className="absolute top-0 bottom-0 z-10 w-px bg-nd-accent" style={{ left: `${nowFrac * 100}%` }} />}
                {/* 目标条 / 里程碑 */}
                {lane.rows.map((row, ri) => row.map((g) => {
                  const left = frac(g.startAt) * 100
                  const c = color(g.categoryId)
                  if (g.isMilestone) {
                    return (
                      <button key={g.id} onClick={() => setEditing(g)} title={g.title} className="absolute flex -translate-x-1/2 items-center gap-1" style={{ left: `${left}%`, top: ri * ROW_H + 6 }}>
                        <Flag size={13} style={{ color: c }} />
                        <span className="whitespace-nowrap text-[11px] text-nd-text-secondary">{g.title}</span>
                      </button>
                    )
                  }
                  const width = Math.max(frac(g.endAt) * 100 - left, 1.5)
                  return (
                    <button key={g.id} onClick={() => setEditing(g)} title={`${g.title} · ${g.progress}%`} className="absolute overflow-hidden rounded-md text-left" style={{ left: `${left}%`, width: `${width}%`, top: ri * ROW_H + 4, height: ROW_H - 8, backgroundColor: `${c}22`, border: `1px solid ${c}` }}>
                      <div className="absolute inset-y-0 left-0" style={{ width: `${g.progress}%`, backgroundColor: `${c}44` }} />
                      <span className="relative z-10 block truncate px-1.5 py-0.5 text-[11px] text-nd-text-primary">{g.title}</span>
                    </button>
                  )
                }))}
              </div>
            </div>
          ))
        )}
      </div>

      {editing && (
        <GoalDialog
          goal={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </div>
  )
}
