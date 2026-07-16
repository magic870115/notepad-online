"use client"

import { useMemo } from 'react'
import { describeCron, computeNextRuns, formatRun, isValidCron } from '@/lib/schedule/cron'

const PRESETS: { label: string; expr: string }[] = [
  { label: '每 30 分钟(工作日 9–18 点)', expr: '0/30 9-18 * * 1-5' },
  { label: '每天 9:00', expr: '0 9 * * *' },
  { label: '每小时整点', expr: '0 * * * *' },
  { label: '每周一 10:00', expr: '0 10 * * 1' },
  { label: '每月 1 号 0:00', expr: '0 0 1 * *' },
]

export default function CronVisualizer({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const valid = useMemo(() => (value.trim() ? isValidCron(value.trim()) : false), [value])
  const desc = useMemo(() => (valid ? describeCron(value.trim()) : ''), [valid, value])
  const nextRuns = useMemo(() => (valid ? computeNextRuns(value.trim(), 5) : []), [valid, value])

  return (
    <div className="rounded-lg border border-nd-border bg-nd-bg p-3">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="cron 表达式,如 0/30 9-18 * * 1-5"
        className={`w-full rounded-lg border bg-nd-surface px-3 py-2 font-mono text-sm text-nd-text-primary outline-none ${
          value.trim() && !valid ? 'border-red-400' : 'border-nd-border focus:border-nd-accent'
        }`}
      />

      {/* 快捷模板 */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.expr}
            type="button"
            onClick={() => onChange(p.expr)}
            className="rounded-full border border-nd-border px-2 py-0.5 text-[11px] text-nd-text-secondary hover:border-nd-accent hover:text-nd-accent"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* 可视化 */}
      {value.trim() && (
        <div className="mt-3 border-t border-nd-border-light pt-3">
          {valid ? (
            <>
              <p className="text-xs text-nd-text-primary">
                <span className="text-nd-text-tertiary">解读:</span> {desc}
              </p>
              <p className="mt-2 mb-1 text-[11px] font-medium text-nd-text-tertiary">未来 5 次触发</p>
              <ul className="flex flex-col gap-0.5">
                {nextRuns.map((d, i) => (
                  <li key={i} className="font-mono text-[11px] text-nd-text-secondary">
                    {formatRun(d)}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-xs text-red-500">无效的 cron 表达式(标准 5 段:分 时 日 月 周)</p>
          )}
        </div>
      )}
    </div>
  )
}
