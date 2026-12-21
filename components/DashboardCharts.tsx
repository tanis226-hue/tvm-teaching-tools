'use client'

import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart,
  Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts'
import { median, histogram, INCOME_BUCKETS } from '@/lib/stats'
import type { SubmissionRow } from '@/lib/db'
import { usd } from '@/lib/format'

const tipMoney = (v: unknown, name: unknown) =>
  name === 'Monthly' ? usd(Number(v)) : String(v)

function percentileSpread(xs: number[]): string {
  if (xs.length === 0) return '-'
  const s = [...xs].sort((a, b) => a - b)
  const at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))]
  return `${usd(at(0.1))} - ${usd(at(0.9))}`
}

export function ClassStats({ rows }: { rows: SubmissionRow[] }) {
  const incomes = rows.map(r => Number(r.desired_income))
  const contributions = rows.map(r => Number(r.first_contribution))
  const values = [
    ["Responses", String(rows.length)],
    ["Median income goal", rows.length ? usd(median(incomes)) : "—"],
    ["Median monthly saving", rows.length ? usd(median(contributions)) : "—"],
    ["Middle 80% of goals", percentileSpread(incomes)],
  ]
  return <dl className="class-stats">{values.map(([title, value]) => (
    <div key={title}><dt>{title}</dt><dd>{value}</dd></div>
  ))}</dl>
}

export function DashboardCharts({ rows }: { rows: SubmissionRow[] }) {
  const incomes = rows.map(r => Number(r.desired_income))
  const buckets = histogram(incomes, INCOME_BUCKETS)
  const scatter = rows.map(r => ({
    x: Number(r.retirement_age),
    y: Number(r.first_contribution),
  }))

  // Explicit bounds rather than the 'dataMin - 2' string form, so an empty
  // session still gets a sensible axis instead of an empty domain.
  const ages = scatter.map(p => p.x)
  const xDomain: [number, number] = ages.length
    ? [Math.min(...ages) - 2, Math.max(...ages) + 2]
    : [45, 80]

  return (
    <div className="class-charts grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">Monthly income goals</h2>
        <p className="mt-1 text-base text-slate-500">Responses by income range in today’s dollars.</p>
        <div className="mt-4 h-80">
          <ResponsiveContainer>
            <BarChart data={buckets} margin={{ top: 12, right: 10, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis dataKey="label" fontSize={13} />
              <YAxis allowDecimals={false} fontSize={13} width={24} />
              <Tooltip />
              <Bar dataKey="count" name="Responses" radius={[6,6,0,0]} fill="var(--color-brand)" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">Saving by retirement age</h2>
        <p className="mt-1 text-base text-slate-500">
          Each dot pairs a retirement age with a first monthly deposit.
        </p>
        <div className="mt-4 h-80">
          <ResponsiveContainer>
            <ScatterChart margin={{ top: 12, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis
                type="number" dataKey="x" name="Retirement age"
                domain={xDomain} allowDecimals={false} fontSize={13}
              />
              <YAxis
                type="number" dataKey="y" name="Monthly"
                tickFormatter={v => usd(v)} fontSize={13} width={64}
              />
              <ZAxis range={[140, 140]} />
              <Tooltip formatter={tipMoney} />
              <Scatter data={scatter} fill="#0A9C80" fillOpacity={0.75} stroke="#046C59" strokeWidth={1} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
