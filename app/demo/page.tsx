'use client'

import { useState } from 'react'
import Link from 'next/link'
import { SiteHeader } from '@/components/SiteHeader'
import { DashboardCharts, ClassStats } from '@/components/DashboardCharts'
import { exampleRows, type Adjustment } from '@/lib/demo'
import { usd } from '@/lib/format'
import { median } from '@/lib/stats'

const choices = [[-5, '5 years earlier'], [0, 'Original ages'], [5, '5 years later']] as const
const original = exampleRows()
const baseline = median(original.map(r => r.first_contribution))

export default function ClassDemo() {
  const [change, setChange] = useState<Adjustment>(0)
  const rows = exampleRows(change)
  const delta = Math.round(median(rows.map(r => r.first_contribution))) - Math.round(baseline)
  return (
    <>
      <SiteHeader />
      <main className="tvm-width classroom">
        <header className="page-intro">
          <div><h1>Classroom demo</h1>
            <p>24 fictional answers. No student records, sign-in or live session.</p>
          </div>
          <Link className="tvm-button secondary" href="/instructor">Start a real class</Link>
        </header>
        <section className="what-if">
          <div>
            <h2>What if everyone changed their retirement age?</h2>
            <p aria-live="polite">{change === 0
              ? 'Keep each income goal fixed and see how the first monthly deposit changes.'
              : 'The median first deposit is ' + usd(Math.abs(delta)) + (delta < 0 ? ' lower' : ' higher') + ' than the original ' + usd(baseline) + '.'}</p>
          </div>
          <div role="group" aria-label="Change all retirement ages">
            {choices.map(([amount, name]) =>
              <button key={name} aria-pressed={amount === change} onClick={() => setChange(amount)}>{name}</button>
            )}
          </div>
        </section>
        <ClassStats rows={rows}/>
        <DashboardCharts rows={rows} />
        <details className="response-list">
          <summary>Explore individual examples</summary>
          <div tabIndex={0} role="region" aria-label="Class scenarios">
            <table>
              <thead><tr><th>Example</th><th>Age now</th><th>Retire at</th><th>Income goal / mo</th><th>First deposit / mo</th></tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{r.current_age}</td><td>{r.retirement_age}</td><td>{usd(r.desired_income)}</td><td>{usd(r.first_contribution)}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
        <p className="model-note">Class assumptions from August 30, 2026. No employer match. <Link href="/retirement">Try the retirement calculator</Link></p>
      </main>
    </>
  )
}
