'use client'

import { useState } from 'react'

export function NumberField({
  label, value, min, max, step = 1, suffix, onChange,
}: {
  label: string; value: number; min: number; max: number
  step?: number; suffix?: string; onChange: (n: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)))
  return (
    <div className="number-control">
      <span>{label}</span>
      <div className="mt-1 flex items-center gap-3">
        <input
          type="number" aria-label={label} inputMode="numeric" value={draft ?? value} min={min} max={max} step={step}
          onChange={e => {
            setDraft(e.target.value)
            const next = Number(e.target.value)
            if (next >= min && next <= max) onChange(clamp(next))
          }}
          onBlur={e => {
            if (e.target.value) onChange(clamp(Number(e.target.value)))
            setDraft(null)
          }}
          className="w-full rounded-lg border border-slate-400 bg-white px-3 py-3 text-lg font-semibold tabular-nums text-slate-900 shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        {suffix && <span className="text-sm text-slate-500">{suffix}</span>}
      </div>
      <input
        type="range" aria-label={label + " slider"} value={value} min={min} max={max} step={step}
        onChange={e => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-brand"
      />
    </div>
  )
}
