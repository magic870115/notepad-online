"use client"

import { useState, useEffect } from 'react'
import { X, Trash2 } from 'lucide-react'
import { listBlocks, updateBlock, deleteBlock, type BlockDTO } from '../api'
import { CategorySelect } from '../ui'

const WD = ['日', '一', '二', '三', '四', '五', '六']

function minToTime(m: number | null): string {
  const v = m ?? 540
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`
}
function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
function toDateInput(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export default function BlockDialog({ blockId, onClose, onSaved }: { blockId: string; onClose: () => void; onSaved: () => void }) {
  const [block, setBlock] = useState<BlockDTO | null>(null)
  const [title, setTitle] = useState('')
  const [recurType, setRecurType] = useState<BlockDTO['recurType']>('weekly')
  const [weekdays, setWeekdays] = useState<number[]>([1])
  const [dayOfMonth, setDayOfMonth] = useState(1)
  const [dateStr, setDateStr] = useState(toDateInput(null))
  const [time, setTime] = useState('09:00')
  const [durationMin, setDurationMin] = useState(45)
  const [checkable, setCheckable] = useState(false)
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    listBlocks().then((bs) => {
      const b = bs.find((x) => x.id === blockId)
      if (!b) return
      setBlock(b)
      setTitle(b.title)
      setRecurType(b.recurType)
      setWeekdays(b.weekdays ? b.weekdays.split(',').map(Number) : [1])
      setDayOfMonth(b.dayOfMonth ?? 1)
      setDateStr(toDateInput(b.startAt))
      setTime(minToTime(b.recurType === 'once' && b.startAt ? new Date(b.startAt).getHours() * 60 + new Date(b.startAt).getMinutes() : b.startMinute))
      setDurationMin(b.durationMin)
      setCheckable(b.checkable)
      setCategoryId(b.categoryId)
    }).catch(() => {})
  }, [blockId])

  const save = async () => {
    if (!title.trim()) return
    setBusy(true)
    const patch: Partial<BlockDTO> = { title: title.trim(), recurType, durationMin, checkable, categoryId }
    if (recurType === 'weekly') { patch.weekdays = weekdays.sort((a, b) => a - b).join(','); patch.startMinute = timeToMin(time) }
    else if (recurType === 'monthly') { patch.dayOfMonth = dayOfMonth; patch.startMinute = timeToMin(time) }
    else { const [y, m, d] = dateStr.split('-').map(Number); const mm = timeToMin(time); patch.startAt = new Date(y, m - 1, d, Math.floor(mm / 60), mm % 60, 0).toISOString() }
    try { await updateBlock(blockId, patch); onSaved(); onClose() } finally { setBusy(false) }
  }

  const remove = async () => {
    setBusy(true)
    try { await deleteBlock(blockId); onSaved(); onClose() } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-xl border border-nd-border bg-nd-surface p-4 shadow-nd-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-nd-text-primary">编辑计划块</h3>
          <button onClick={onClose} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:bg-nd-hover"><X size={15} /></button>
        </div>

        {!block ? (
          <p className="py-6 text-center text-sm text-nd-text-tertiary">加载中…</p>
        ) : (
          <>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="名称,如「语文」" className="mb-3 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent" />

            <div className="mb-3 flex gap-1 rounded-lg bg-nd-hover p-0.5">
              {(['weekly', 'monthly', 'once'] as const).map((r) => (
                <button key={r} onClick={() => setRecurType(r)} className={`flex-1 rounded-md py-1 text-xs font-medium ${recurType === r ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'}`}>{r === 'weekly' ? '每周' : r === 'monthly' ? '每月' : '单次'}</button>
              ))}
            </div>

            {recurType === 'weekly' && (
              <div className="mb-3 flex flex-wrap gap-1">
                {WD.map((w, i) => (
                  <button key={i} onClick={() => setWeekdays((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i])} className={`h-7 w-7 rounded-md text-xs ${weekdays.includes(i) ? 'bg-nd-accent text-white' : 'bg-nd-hover text-nd-text-secondary'}`}>{w}</button>
                ))}
              </div>
            )}
            {recurType === 'monthly' && (
              <div className="mb-3 flex items-center gap-2 text-xs text-nd-text-secondary">每月 <input type="number" min={1} max={31} value={dayOfMonth} onChange={(e) => setDayOfMonth(Math.max(1, Math.min(31, +e.target.value || 1)))} className="w-16 rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" /> 号</div>
            )}
            {recurType === 'once' && (
              <input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="mb-3 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent" />
            )}

            <div className="mb-3 flex items-center gap-3">
              <label className="flex items-center gap-1 text-xs text-nd-text-secondary">时间 <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" /></label>
              <label className="flex items-center gap-1 text-xs text-nd-text-secondary">时长 <input type="number" min={5} step={5} value={durationMin} onChange={(e) => setDurationMin(Math.max(5, +e.target.value || 5))} className="w-16 rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" /> 分</label>
            </div>

            <label className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-nd-text-secondary">
              <input type="checkbox" checked={checkable} onChange={(e) => setCheckable(e.target.checked)} className="accent-[var(--color-accent)]" /> 可打卡
            </label>

            <div className="mb-3"><CategorySelect value={categoryId} onChange={setCategoryId} className="w-full" /></div>

            <div className="flex items-center justify-between">
              <button onClick={remove} disabled={busy} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-red-500 hover:bg-red-500/5"><Trash2 size={13} /> 删除</button>
              <div className="flex gap-2">
                <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs text-nd-text-secondary hover:bg-nd-hover">取消</button>
                <button onClick={save} disabled={busy} className="rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover disabled:opacity-50">保存</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
