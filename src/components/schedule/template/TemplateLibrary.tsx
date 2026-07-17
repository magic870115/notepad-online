"use client"

import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2, ListChecks, BellRing, Clock, CalendarClock } from 'lucide-react'
import { listTemplates, createTemplate, deleteTemplate, type TemplateDTO, type TemplateType } from '../api'
import { CategorySelect } from '../ui'
import { isValidCron } from '@/lib/schedule/cron'

const TYPE_META: Record<TemplateType, { label: string; icon: typeof ListChecks }> = {
  TODO: { label: '待办', icon: ListChecks },
  EVENT: { label: '事件', icon: Clock },
  REMINDER: { label: '提醒', icon: BellRing },
  BLOCK: { label: '计划', icon: CalendarClock },
}

export default function TemplateLibrary() {
  const [templates, setTemplates] = useState<TemplateDTO[]>([])
  const [loading, setLoading] = useState(true)

  const [type, setType] = useState<TemplateType>('TODO')
  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  const [cronExpr, setCronExpr] = useState('0 9 * * *')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      setTemplates(await listTemplates())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const add = async () => {
    if (!name.trim() || !title.trim()) return setError('请填写模板名与标题')
    if (type === 'REMINDER' && !isValidCron(cronExpr.trim())) return setError('无效的 cron 表达式')
    setError('')
    const payload: Record<string, unknown> = { title: title.trim(), categoryId }
    if (type === 'REMINDER') payload.cronExpr = cronExpr.trim()
    try {
      await createTemplate({ type, name: name.trim(), payload })
      setName('')
      setTitle('')
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败')
    }
  }

  const remove = async (id: string) => {
    await deleteTemplate(id)
    setTemplates((prev) => prev.filter((x) => x.id !== id))
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <p className="mb-4 text-xs text-nd-text-tertiary">
        预置常用项。待办/事件模板可在「日历」中拖拽到某一天快速生成。
      </p>

      {/* 新建模板 */}
      <div className="mb-6 rounded-xl border border-nd-border bg-nd-surface p-4">
        <div className="mb-3 flex gap-1 rounded-lg bg-nd-hover p-0.5">
          {(Object.keys(TYPE_META) as TemplateType[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`flex-1 rounded-md py-1 text-xs font-medium transition-colors ${
                type === t ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'
              }`}
            >
              {TYPE_META[t].label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="模板名(如「每日站会」)"
            className="w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="生成时的标题"
            className="w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
          />
          {type === 'REMINDER' && (
            <input
              value={cronExpr}
              onChange={(e) => setCronExpr(e.target.value)}
              placeholder="cron 表达式"
              className="w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 font-mono text-sm text-nd-text-primary outline-none focus:border-nd-accent"
            />
          )}
          <div className="flex items-center gap-2">
            <CategorySelect value={categoryId} onChange={setCategoryId} />
            <button
              onClick={add}
              className="ml-auto flex items-center gap-1.5 rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover"
            >
              <Plus size={14} /> 添加模板
            </button>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      </div>

      {/* 模板列表 */}
      {loading ? (
        <p className="text-center text-sm text-nd-text-tertiary">加载中…</p>
      ) : templates.length === 0 ? (
        <p className="mt-10 text-center text-sm text-nd-text-tertiary">还没有模板</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {templates.map((tpl) => {
            const Icon = TYPE_META[tpl.type].icon
            return (
              <li key={tpl.id} className="group flex items-center gap-3 rounded-lg border border-nd-border bg-nd-surface px-3 py-2.5">
                <Icon size={16} className="shrink-0 text-nd-accent" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-nd-text-primary">{tpl.name}</p>
                  <p className="truncate text-[11px] text-nd-text-tertiary">
                    {TYPE_META[tpl.type].label} · {String((tpl.payload as { title?: string })?.title ?? '')}
                  </p>
                </div>
                <button
                  onClick={() => remove(tpl.id)}
                  className="shrink-0 text-nd-text-tertiary opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
                  aria-label="删除"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
