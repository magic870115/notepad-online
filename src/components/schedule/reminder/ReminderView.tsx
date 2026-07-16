"use client"

import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2, Send, Power } from 'lucide-react'
import {
  listReminders,
  createReminder,
  updateReminder,
  deleteReminder,
  triggerReminder,
  type ReminderDTO,
} from '../api'
import { CategoryBadge, CategorySelect } from '../ui'
import CronBuilder from './CronBuilder'
import { describeCron, computeNextRuns, formatRun, isValidCron } from '@/lib/schedule/cron'
import { format } from '@/lib/schedule/date'

function toLocalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function ReminderView() {
  const [reminders, setReminders] = useState<ReminderDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<'cron' | 'date'>('cron')
  const [cronExpr, setCronExpr] = useState('0/30 9-18 * * 1-5')
  const [remindAt, setRemindAt] = useState(toLocalInput(new Date()))
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      setReminders(await listReminders())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const add = async () => {
    if (!title.trim()) return setError('请填写标题')
    if (mode === 'cron' && !isValidCron(cronExpr.trim())) return setError('无效的 cron 表达式')
    setError('')
    try {
      await createReminder({
        title: title.trim(),
        ...(mode === 'cron'
          ? { cronExpr: cronExpr.trim() }
          : { remindAt: new Date(remindAt).toISOString() }),
        categoryId,
        webhookUrl: webhookUrl.trim() || null,
      })
      setTitle('')
      setWebhookUrl('')
      setShowForm(false)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败')
    }
  }

  const toggle = async (r: ReminderDTO) => {
    await updateReminder(r.id, { enabled: !r.enabled })
    setReminders((prev) => prev.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))
  }

  const remove = async (id: string) => {
    await deleteReminder(id)
    setReminders((prev) => prev.filter((x) => x.id !== id))
  }

  const fire = async (id: string) => {
    try {
      await triggerReminder(id)
    } catch {
      /* 忽略 */
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-nd-text-primary">提醒规则</h2>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="flex items-center gap-1.5 rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover"
        >
          <Plus size={14} /> 新建提醒
        </button>
      </div>

      {showForm && (
        <div className="mb-6 rounded-xl border border-nd-border bg-nd-surface p-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="提醒标题,如「喝水提醒」"
            className="mb-3 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
          />
          {/* 模式:周期 cron / 指定日期 */}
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
            <input
              type="datetime-local"
              value={remindAt}
              onChange={(e) => setRemindAt(e.target.value)}
              className="w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
            />
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <CategorySelect value={categoryId} onChange={setCategoryId} />
            <input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="webhook URL(可选,预留)"
              className="min-w-0 flex-1 rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
            />
          </div>
          {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="rounded-lg px-3 py-1.5 text-xs text-nd-text-secondary hover:bg-nd-hover">
              取消
            </button>
            <button onClick={add} className="rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover">
              保存
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-center text-sm text-nd-text-tertiary">加载中…</p>
      ) : reminders.length === 0 ? (
        <p className="mt-10 text-center text-sm text-nd-text-tertiary">还没有提醒规则</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {reminders.map((r) => {
            const oneTime = !!r.remindAt
            const valid = !oneTime && !!r.cronExpr && isValidCron(r.cronExpr)
            const next = valid && r.cronExpr ? computeNextRuns(r.cronExpr, 1)[0] : null
            return (
              <li key={r.id} className="group rounded-xl border border-nd-border bg-nd-surface p-3">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggle(r)}
                    className={`mt-0.5 shrink-0 ${r.enabled ? 'text-nd-accent' : 'text-nd-text-tertiary'}`}
                    aria-label="启用/停用"
                    title={r.enabled ? '已启用' : '已停用'}
                  >
                    <Power size={16} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-medium ${r.enabled ? 'text-nd-text-primary' : 'text-nd-text-tertiary'}`}>
                        {r.title}
                      </p>
                      <CategoryBadge categoryId={r.categoryId} />
                    </div>
                    {oneTime ? (
                      <p className="mt-0.5 text-[11px] text-nd-text-secondary">
                        <span className="text-nd-text-tertiary">指定时间 · </span>
                        {format(new Date(r.remindAt!), 'yyyy/M/d HH:mm')}
                      </p>
                    ) : (
                      <>
                        <p className="mt-0.5 font-mono text-[11px] text-nd-text-tertiary">{r.cronExpr}</p>
                        <p className="mt-0.5 text-[11px] text-nd-text-secondary">
                          {valid && r.cronExpr ? describeCron(r.cronExpr) : '无效表达式'}
                          {next && <span className="text-nd-text-tertiary"> · 下次 {formatRun(next)}</span>}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button onClick={() => fire(r.id)} className="rounded p-1 text-nd-text-tertiary hover:text-nd-accent" title="手动触发一次">
                      <Send size={15} />
                    </button>
                    <button onClick={() => remove(r.id)} className="rounded p-1 text-nd-text-tertiary hover:text-red-500" title="删除">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
