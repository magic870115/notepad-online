"use client"

import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { listEvents, createEvent, deleteEvent, type EventDTO } from '../api'
import { CategoryBadge, CategorySelect } from '../ui'
import { format } from '@/lib/schedule/date'

export default function EventTimeline() {
  const [events, setEvents] = useState<EventDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [log, setLog] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      setEvents(await listEvents())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const add = async () => {
    if (!title.trim()) return
    setError('')
    try {
      await createEvent({ title: title.trim(), log: log.trim() || undefined, categoryId })
      setTitle('')
      setLog('')
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : '记录失败')
    }
  }

  const remove = async (id: string) => {
    await deleteEvent(id)
    setEvents((prev) => prev.filter((x) => x.id !== id))
  }

  // 按日期分组
  const groups = events.reduce<Record<string, EventDTO[]>>((acc, e) => {
    const key = format(new Date(e.occurredAt), 'yyyy-MM-dd')
    ;(acc[key] ??= []).push(e)
    return acc
  }, {})

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      {/* 记录事件 */}
      <div className="mb-6 rounded-xl border border-nd-border bg-nd-surface p-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="记录一件刚完成的事…"
          className="mb-2 w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
        />
        <textarea
          value={log}
          onChange={(e) => setLog(e.target.value)}
          placeholder="备注(可选)"
          rows={2}
          className="mb-2 w-full resize-none rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
        />
        <div className="flex items-center gap-2">
          <CategorySelect value={categoryId} onChange={setCategoryId} />
          <button
            onClick={add}
            className="ml-auto flex items-center gap-1.5 rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover"
          >
            <Plus size={14} /> 记录(此刻)
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      </div>

      {/* 时间线 */}
      {loading ? (
        <p className="text-center text-sm text-nd-text-tertiary">加载中…</p>
      ) : events.length === 0 ? (
        <p className="mt-10 text-center text-sm text-nd-text-tertiary">还没有事件记录</p>
      ) : (
        <div className="relative pl-6">
          <div className="absolute bottom-2 left-[7px] top-2 w-px bg-nd-border" />
          {Object.entries(groups).map(([date, list]) => (
            <div key={date} className="mb-5">
              <div className="mb-2 -ml-6 flex items-center gap-2">
                <span className="ml-[2px] h-2.5 w-2.5 rounded-full bg-nd-accent ring-4 ring-nd-bg" />
                <span className="text-xs font-medium text-nd-text-secondary">
                  {format(new Date(date), 'yyyy 年 M 月 d 日')}
                </span>
              </div>
              <ul className="flex flex-col gap-2">
                {list.map((e) => (
                  <li
                    key={e.id}
                    className="group rounded-lg border border-nd-border bg-nd-surface px-3 py-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-nd-text-tertiary">{format(new Date(e.occurredAt), 'HH:mm')}</span>
                          <p className="truncate text-sm text-nd-text-primary">{e.title}</p>
                        </div>
                        {e.log && <p className="mt-1 whitespace-pre-wrap text-xs text-nd-text-secondary">{e.log}</p>}
                        <div className="mt-1">
                          <CategoryBadge categoryId={e.categoryId} />
                        </div>
                      </div>
                      <button
                        onClick={() => remove(e.id)}
                        className="shrink-0 text-nd-text-tertiary opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
                        aria-label="删除"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
