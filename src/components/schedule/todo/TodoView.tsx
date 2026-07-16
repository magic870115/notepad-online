"use client"

import { useEffect, useState, useCallback } from 'react'
import { Plus, Check, Trash2, Circle } from 'lucide-react'
import { listTodos, createTodo, updateTodo, deleteTodo, type TodoDTO } from '../api'
import { CategoryBadge, CategorySelect } from '../ui'
import { format } from '@/lib/schedule/date'

function toLocalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function TodoView() {
  const [todos, setTodos] = useState<TodoDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [planStart, setPlanStart] = useState(toLocalInput(new Date()))
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      setTodos(await listTodos())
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
      await createTodo({ title: title.trim(), planStart: new Date(planStart).toISOString(), categoryId })
      setTitle('')
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败')
    }
  }

  const toggle = async (t: TodoDTO) => {
    await updateTodo(t.id, { done: !t.done })
    setTodos((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
  }

  const remove = async (id: string) => {
    await deleteTodo(id)
    setTodos((prev) => prev.filter((x) => x.id !== id))
  }

  const pending = todos.filter((t) => !t.done)
  const done = todos.filter((t) => t.done)

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      {/* 新建 */}
      <div className="mb-6 rounded-xl border border-nd-border bg-nd-surface p-4">
        <div className="flex flex-col gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="添加待办…"
            className="w-full rounded-lg border border-nd-border bg-nd-bg px-3 py-2 text-sm text-nd-text-primary outline-none focus:border-nd-accent"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="datetime-local"
              value={planStart}
              onChange={(e) => setPlanStart(e.target.value)}
              className="rounded-lg border border-nd-border bg-nd-bg px-2 py-1.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent"
            />
            <CategorySelect value={categoryId} onChange={setCategoryId} />
            <button
              onClick={add}
              className="ml-auto flex items-center gap-1.5 rounded-lg bg-nd-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-nd-accent-hover"
            >
              <Plus size={14} /> 添加
            </button>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      </div>

      {loading ? (
        <p className="text-center text-sm text-nd-text-tertiary">加载中…</p>
      ) : (
        <>
          <TodoList items={pending} onToggle={toggle} onRemove={remove} />
          {done.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-medium text-nd-text-tertiary">已完成 ({done.length})</p>
              <TodoList items={done} onToggle={toggle} onRemove={remove} />
            </div>
          )}
          {todos.length === 0 && (
            <p className="mt-10 text-center text-sm text-nd-text-tertiary">还没有待办,添加一个吧</p>
          )}
        </>
      )}
    </div>
  )
}

function TodoList({
  items,
  onToggle,
  onRemove,
}: {
  items: TodoDTO[]
  onToggle: (t: TodoDTO) => void
  onRemove: (id: string) => void
}) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((t) => (
        <li
          key={t.id}
          className="group flex items-center gap-3 rounded-lg border border-nd-border bg-nd-surface px-3 py-2.5"
        >
          <button onClick={() => onToggle(t)} className="shrink-0 text-nd-accent" aria-label="切换完成">
            {t.done ? <Check size={18} /> : <Circle size={18} className="text-nd-text-tertiary" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm ${t.done ? 'text-nd-text-tertiary line-through' : 'text-nd-text-primary'}`}>
              {t.title}
            </p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-[11px] text-nd-text-tertiary">
                {format(new Date(t.planStart), 'M月d日 HH:mm')}
              </span>
              <CategoryBadge categoryId={t.categoryId} />
            </div>
          </div>
          <button
            onClick={() => onRemove(t.id)}
            className="shrink-0 text-nd-text-tertiary opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
            aria-label="删除"
          >
            <Trash2 size={16} />
          </button>
        </li>
      ))}
    </ul>
  )
}
