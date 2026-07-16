"use client"

import { useState } from 'react'
import { describeCron, computeNextRuns, formatRun, isValidCron } from '@/lib/schedule/cron'

type Mode = 'every' | 'interval' | 'range' | 'specific'
interface FieldState { mode: Mode; interval: number; a: number; b: number; values: number[] }

interface FieldDef { key: string; label: string; unit: string; min: number; max: number; labels?: string[] }

const BASE_FIELDS: FieldDef[] = [
  { key: 'minute', label: '分', unit: '分钟', min: 0, max: 59 },
  { key: 'hour', label: '时', unit: '小时', min: 0, max: 23 },
  { key: 'dom', label: '日', unit: '天', min: 1, max: 31 },
  { key: 'month', label: '月', unit: '月', min: 1, max: 12 },
  { key: 'dow', label: '周', unit: '', min: 0, max: 6, labels: ['日', '一', '二', '三', '四', '五', '六'] },
]
const SECOND_FIELD: FieldDef = { key: 'second', label: '秒', unit: '秒', min: 0, max: 59 }

const PRESETS: { label: string; expr: string }[] = [
  { label: '每秒', expr: '* * * * * *' },
  { label: '每分', expr: '* * * * *' },
  { label: '每时', expr: '0 * * * *' },
  { label: '每日', expr: '0 9 * * *' },
  { label: '每周', expr: '0 9 * * 1' },
  { label: '每月', expr: '0 9 1 * *' },
  { label: '每年', expr: '0 9 1 1 *' },
  { label: '工作日 9–18 每 30 分', expr: '0/30 9-18 * * 1-5' },
]

function defaultField(): FieldState { return { mode: 'every', interval: 5, a: 0, b: 0, values: [] } }

function parseToken(tok: string | undefined): FieldState {
  const base = defaultField()
  if (tok == null || tok === '*') return base
  let m: RegExpMatchArray | null
  if ((m = tok.match(/^(?:\*|\d+)\/(\d+)$/))) return { ...base, mode: 'interval', interval: Math.max(1, +m[1]) }
  if ((m = tok.match(/^(\d+)-(\d+)$/))) return { ...base, mode: 'range', a: +m[1], b: +m[2] }
  if (/^\d+(,\d+)*$/.test(tok)) return { ...base, mode: 'specific', values: tok.split(',').map(Number) }
  return base // 无法表示的复杂表达式,回退为「每」(仍可用下方文本框自由编辑)
}

function composeToken(f: FieldState): string {
  switch (f.mode) {
    case 'every': return '*'
    case 'interval': return `*/${Math.max(1, f.interval)}`
    case 'range': return `${f.a}-${f.b}`
    case 'specific': return f.values.length ? [...f.values].sort((x, y) => x - y).join(',') : '*'
  }
}

function parseExpr(expr: string): { hasSeconds: boolean; fields: Record<string, FieldState> } {
  const parts = expr.trim().split(/\s+/)
  const hasSeconds = parts.length === 6
  const tokens = hasSeconds ? parts : ['*', ...parts] // 占位秒
  const defs = [SECOND_FIELD, ...BASE_FIELDS]
  const fields: Record<string, FieldState> = {}
  defs.forEach((d, i) => { fields[d.key] = parseToken(tokens[i]) })
  return { hasSeconds, fields }
}

export default function CronBuilder({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  // 仅初始化一次(挂载时按传入 value 解析各段)
  const [hasSeconds, setHasSeconds] = useState(() => parseExpr(value || '* * * * *').hasSeconds)
  const [fields, setFields] = useState<Record<string, FieldState>>(() => parseExpr(value || '* * * * *').fields)

  const defs = hasSeconds ? [SECOND_FIELD, ...BASE_FIELDS] : BASE_FIELDS

  const emit = (nextFields: Record<string, FieldState>, seconds: boolean) => {
    const ds = seconds ? [SECOND_FIELD, ...BASE_FIELDS] : BASE_FIELDS
    const expr = ds.map((d) => composeToken(nextFields[d.key])).join(' ')
    onChange(expr)
  }

  const updateField = (key: string, patch: Partial<FieldState>) => {
    const next = { ...fields, [key]: { ...fields[key], ...patch } }
    setFields(next)
    emit(next, hasSeconds)
  }

  const toggleSeconds = () => {
    const next = !hasSeconds
    setHasSeconds(next)
    emit(fields, next)
  }

  // 文本框直接编辑时反向解析回各段
  const onRawChange = (raw: string) => {
    const parsed = parseExpr(raw || '* * * * *')
    setHasSeconds(parsed.hasSeconds)
    setFields(parsed.fields)
    onChange(raw)
  }

  const valid = value.trim() ? isValidCron(value.trim()) : false
  const desc = valid ? describeCron(value.trim()) : ''
  const nextRuns = valid ? computeNextRuns(value.trim(), 5) : []

  return (
    <div className="rounded-lg border border-nd-border bg-nd-bg p-3">
      {/* 频率快捷 */}
      <div className="mb-2 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button key={p.expr} type="button" onClick={() => onRawChange(p.expr)} className="rounded-full border border-nd-border px-2 py-0.5 text-[11px] text-nd-text-secondary hover:border-nd-accent hover:text-nd-accent">{p.label}</button>
        ))}
      </div>

      {/* 秒开关 */}
      <label className="mb-2 flex cursor-pointer items-center gap-2 text-xs text-nd-text-secondary">
        <input type="checkbox" checked={hasSeconds} onChange={toggleSeconds} className="accent-[var(--color-accent)]" />
        启用「秒」段(6 段 cron)
      </label>

      {/* 各段 */}
      <div className="flex flex-col gap-2">
        {defs.map((d) => (
          <FieldRow key={d.key} def={d} state={fields[d.key]} onChange={(patch) => updateField(d.key, patch)} />
        ))}
      </div>

      {/* 表达式 + 描述 + 预览 */}
      <div className="mt-3 border-t border-nd-border-light pt-3">
        <input
          value={value}
          onChange={(e) => onRawChange(e.target.value)}
          className={`w-full rounded-lg border bg-nd-surface px-3 py-1.5 font-mono text-sm text-nd-text-primary outline-none ${value.trim() && !valid ? 'border-red-400' : 'border-nd-border focus:border-nd-accent'}`}
        />
        {value.trim() && (
          valid ? (
            <>
              <p className="mt-2 text-xs text-nd-text-primary"><span className="text-nd-text-tertiary">解读:</span> {desc}</p>
              <p className="mt-2 mb-1 text-[11px] font-medium text-nd-text-tertiary">未来 5 次触发</p>
              <ul className="flex flex-col gap-0.5">
                {nextRuns.map((r, i) => <li key={i} className="font-mono text-[11px] text-nd-text-secondary">{formatRun(r)}</li>)}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-xs text-red-500">无效的 cron 表达式</p>
          )
        )}
      </div>
    </div>
  )
}

function FieldRow({ def, state, onChange }: { def: FieldDef; state: FieldState; onChange: (patch: Partial<FieldState>) => void }) {
  const MODES: { key: Mode; label: string }[] = [
    { key: 'every', label: '每' },
    { key: 'interval', label: '间隔' },
    { key: 'range', label: '范围' },
    { key: 'specific', label: '指定' },
  ]
  const range = Array.from({ length: def.max - def.min + 1 }, (_, i) => def.min + i)
  const clamp = (n: number) => Math.min(def.max, Math.max(def.min, n))
  const cellLabel = (n: number) => (def.labels ? def.labels[n - def.min] : String(n))

  return (
    <div className="rounded-lg border border-nd-border-light bg-nd-surface p-2">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="w-6 shrink-0 text-xs font-semibold text-nd-text-primary">{def.label}</span>
        <div className="flex gap-0.5 rounded bg-nd-hover p-0.5">
          {MODES.map((m) => (
            <button key={m.key} onClick={() => onChange({ mode: m.key })} className={`rounded px-2 py-0.5 text-[11px] font-medium ${state.mode === m.key ? 'bg-nd-surface text-nd-text-primary shadow-nd-sm' : 'text-nd-text-secondary'}`}>{m.label}</button>
          ))}
        </div>
      </div>

      {state.mode === 'every' && <p className="pl-8 text-[11px] text-nd-text-tertiary">每{def.unit || def.label}都触发</p>}

      {state.mode === 'interval' && (
        <div className="flex items-center gap-1.5 pl-8 text-xs text-nd-text-secondary">
          每
          <input type="number" min={1} max={def.max} value={state.interval} onChange={(e) => onChange({ interval: Math.max(1, +e.target.value || 1) })} className="w-14 rounded border border-nd-border bg-nd-bg px-1.5 py-0.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
          {def.unit || def.label}
        </div>
      )}

      {state.mode === 'range' && (
        <div className="flex items-center gap-1.5 pl-8 text-xs text-nd-text-secondary">
          <input type="number" min={def.min} max={def.max} value={state.a} onChange={(e) => onChange({ a: clamp(+e.target.value || def.min) })} className="w-14 rounded border border-nd-border bg-nd-bg px-1.5 py-0.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
          到
          <input type="number" min={def.min} max={def.max} value={state.b} onChange={(e) => onChange({ b: clamp(+e.target.value || def.min) })} className="w-14 rounded border border-nd-border bg-nd-bg px-1.5 py-0.5 text-xs text-nd-text-primary outline-none focus:border-nd-accent" />
        </div>
      )}

      {state.mode === 'specific' && (
        <div className="max-h-24 overflow-y-auto pl-8">
          <div className="flex flex-wrap gap-1">
            {range.map((n) => {
              const on = state.values.includes(n)
              return (
                <button
                  key={n}
                  onClick={() => onChange({ values: on ? state.values.filter((v) => v !== n) : [...state.values, n] })}
                  className={`min-w-[26px] rounded px-1 py-0.5 text-[11px] transition-colors ${on ? 'bg-nd-accent text-white' : 'bg-nd-hover text-nd-text-secondary hover:bg-nd-active'}`}
                >
                  {cellLabel(n)}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
