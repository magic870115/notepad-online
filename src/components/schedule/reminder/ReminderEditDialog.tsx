"use client"

import { useState } from 'react'
import { X } from 'lucide-react'
import { updateReminder, type ReminderDTO } from '../api'
import { CategorySelect } from '../ui'
import CronBuilder from './CronBuilder'
import { isValidCron } from '@/lib/schedule/cron'

function toLocalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function ReminderEditDialog({ reminder, onClose, onSaved }: { reminder: ReminderDTO; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(reminder.title)
  const [mode, setMode] = useState<'cron' | 'date'>(reminder.remindAt ? 'date' : 'cron')
  const [cronExpr, setCronExpr] = useState(reminder.cronExpr ?? '0 9 * * *')
  const [remindAt, setRemindAt] = useState(reminder.remindAt ? toLocalInput(new Date(reminder.remindAt)) : toLocalInput(new Date()))
  const [categoryId, setCategoryId] = useState<string | null>(reminder.categoryId)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!title.trim()) return setError('请填写标题')
    if (mode === 'cron' && !isValidCron(cronExpr.trim())) return setError('无效的 cron 表达式')
    setError('')
    setBusy(true)
    try {
      await updateReminder(reminder.id, {
        title: title.trim(),
        categoryId,
        ...(mode === 'cron' ? { cronExpr: cronExpr.trim() } : { remindAt: new Date(remindAt).toISOString() }),
      })
      onSaved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-xl border border-nd-border bg-nd-surface shadow-nd-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-nd-border px-4 py-3">
          <h3 className="text-sm font-semibold text-nd-text-primary">编辑提醒</h3>
          <button onClick={onClose} className="flex h-6 w-6 items-center justify-center rounded text-nd-text-tertiary hover:bg-nd-hover"><X size={15} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="提醒标题"
            className="mb-3 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
          />
          <div className="mb-3 flex gap-1 rounded-lg bg-nd-hover p-0.5">
            {(['cron', 'date'] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={`flex-1 rounded-md py-1 text-xs font-medium transition-colors ${mode === m ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'}`}>
                {m === 'cron' ? '周期(cron)' : '指定日期'}
              </button>
            ))}
          </div>
          {mode === 'cron' ? (
            <CronBuilder value={cronExpr} onChange={setCronExpr} />
          ) : (
            <input type="datetime-local" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} className="w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent" />
          )}
          <div className="mt-3">
            <CategorySelect value={categoryId} onChange={setCategoryId} className="w-full" />
          </div>
          {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-nd-border p-3">
          <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs text-nd-text-secondary hover:bg-nd-hover">取消</button>
          <button onClick={save} disabled={busy} className="rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover disabled:opacity-50">保存</button>
        </div>
      </div>
    </div>
  )
}
