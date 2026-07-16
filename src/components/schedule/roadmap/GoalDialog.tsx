"use client"

import { useState } from 'react'
import { X, Trash2 } from 'lucide-react'
import { createGoal, updateGoal, deleteGoal, type GoalDTO } from '../api'
import { CategorySelect } from '../ui'

function toDateInput(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function todayInput() { return toDateInput(new Date().toISOString()) }
function plusYear(dateStr: string) {
  const d = new Date(dateStr); d.setFullYear(d.getFullYear() + 1)
  return toDateInput(d.toISOString())
}

export default function GoalDialog({ goal, onClose, onSaved }: { goal: GoalDTO | null; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(goal?.title ?? '')
  const [isMilestone, setIsMilestone] = useState(goal?.isMilestone ?? false)
  const [startAt, setStartAt] = useState(goal ? toDateInput(goal.startAt) : todayInput())
  const [endAt, setEndAt] = useState(goal ? toDateInput(goal.endAt) : plusYear(todayInput()))
  const [categoryId, setCategoryId] = useState<string | null>(goal?.categoryId ?? null)
  const [progress, setProgress] = useState(goal?.progress ?? 0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!title.trim()) return setError('请填写目标名称')
    if (!isMilestone && new Date(endAt) < new Date(startAt)) return setError('结束日期不能早于开始日期')
    setError('')
    setBusy(true)
    try {
      const payload = {
        title: title.trim(),
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(isMilestone ? startAt : endAt).toISOString(),
        isMilestone,
        progress,
        categoryId,
      }
      if (goal) await updateGoal(goal.id, payload)
      else await createGoal(payload)
      onSaved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!goal) return
    setBusy(true)
    try { await deleteGoal(goal.id); onSaved(); onClose() } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-xl border border-nd-border bg-nd-surface p-4 shadow-nd-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-nd-text-primary">{goal ? '编辑目标' : '新建目标'}</h3>
          <button onClick={onClose} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:bg-nd-hover"><X size={15} /></button>
        </div>

        <input value={title} autoFocus onChange={(e) => setTitle(e.target.value)} placeholder="目标名称,如「攒够首付」" className="mb-3 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent" />

        <label className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-nd-text-secondary">
          <input type="checkbox" checked={isMilestone} onChange={(e) => setIsMilestone(e.target.checked)} className="accent-[var(--color-accent)]" />
          里程碑(单个时间点)
        </label>

        <div className="mb-3 flex items-center gap-2 text-xs text-nd-text-secondary">
          <span className="w-8">{isMilestone ? '时间' : '起'}</span>
          <input type="date" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="flex-1 rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
        </div>
        {!isMilestone && (
          <div className="mb-3 flex items-center gap-2 text-xs text-nd-text-secondary">
            <span className="w-8">止</span>
            <input type="date" value={endAt} onChange={(e) => setEndAt(e.target.value)} className="flex-1 rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
          </div>
        )}

        <div className="mb-3">
          <CategorySelect value={categoryId} onChange={setCategoryId} className="w-full" />
        </div>

        {!isMilestone && (
          <div className="mb-3">
            <div className="mb-1 flex justify-between text-xs text-nd-text-secondary"><span>进度</span><span>{progress}%</span></div>
            <input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(+e.target.value)} className="w-full accent-[var(--color-accent)]" />
          </div>
        )}

        {error && <p className="mb-2 text-xs text-red-500">{error}</p>}

        <div className="flex items-center justify-between">
          {goal ? (
            <button onClick={remove} disabled={busy} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-red-500 hover:bg-red-500/5"><Trash2 size={13} /> 删除</button>
          ) : <span />}
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs text-nd-text-secondary hover:bg-nd-hover">取消</button>
            <button onClick={save} disabled={busy} className="rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover disabled:opacity-50">{goal ? '保存' : '创建'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
