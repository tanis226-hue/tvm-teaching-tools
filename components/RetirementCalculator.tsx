'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { solveRetirement, toTodaysDollars } from '@/lib/retirement'
import { INFLATION, RETURN_PRE, RETURN_POST } from '@/lib/assumptions'
import { getDeviceHash } from '@/lib/device'
import { usd } from '@/lib/format'
import { NumberField } from '@/components/NumberField'
import { ResultCard } from '@/components/ResultCard'
import { AssumptionsPanel } from '@/components/AssumptionsPanel'
import { FormulaToggle } from '@/components/FormulaToggle'
import { RetirementCharts } from '@/components/RetirementCharts'

const MATCH_PRESETS = [0, 0.25, 0.5, 1]

/**
 * One calculator, two entry points. With a `code` it is the in-class version
 * and can submit to the session; without one it is the practice version a
 * student can revisit any time. Sharing the component is what keeps the
 * numbers a student sees at home identical to the ones from the lecture.
 */
export function RetirementCalculator({ code }: { code?: string }) {
  const [currentAge, setCurrentAge] = useState(20)
  const [retirementAge, setRetirementAge] = useState(65)
  const [desiredIncome, setDesiredIncome] = useState(5000)
  const [matchRate, setMatchRate] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  const safeRetirementAge = Math.max(retirementAge, currentAge + 1)
  const input = useMemo(
    () => ({
      currentAge,
      retirementAge: safeRetirementAge,
      desiredMonthlyIncome: desiredIncome,
      matchRate,
    }),
    [currentAge, safeRetirementAge, desiredIncome, matchRate],
  )
  const r = useMemo(() => solveRetirement(input), [input])
  const years = safeRetirementAge - currentAge

  useEffect(() => {
    setStatus('idle')
  }, [input])

  async function submit() {
    if (!code) return
    setStatus('sending')
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code,
          deviceHash: getDeviceHash(code),
          currentAge,
          retirementAge: safeRetirementAge,
          desiredIncome,
          matchRate,
        }),
      })
      if (res.ok) {
        setStatus('sent')
        return
      }
      const body = await res.json().catch(() => null)
      setError(body?.error ?? `Something went wrong (${res.status})`)
    } catch {
      setError('Could not reach the server')
    }
    setStatus('error')
  }

  return (
    <main className="tvm-width retire">
      <header className="page-intro"><div>
        <h1 className="text-2xl font-bold text-slate-900">What will retirement cost you?</h1>
        <p className="mt-1 text-sm text-slate-500">
          {code ? `Session ${code}` : 'Practice mode. Nothing you enter here is sent anywhere.'}
        </p></div>
        <span className="model-note">Class assumptions from August 30, 2026</span>
      </header>
      <div className="retirement-lab">

      <section className="retirement-fields">
        <h2>Set your goal</h2>
        <NumberField
          label="Your age now" value={currentAge} min={16} max={70}
          onChange={n => {
            setCurrentAge(n)
            if (retirementAge <= n) setRetirementAge(n + 1)
          }}
        />
        <NumberField
          label="Retire at age" value={safeRetirementAge} min={Math.max(45, currentAge + 1)} max={80}
          onChange={setRetirementAge}
        />
        <NumberField
          label="Monthly income you want, in today's dollars"
          value={desiredIncome} min={500} max={50000} step={100}
          onChange={setDesiredIncome}
        />

        <div>
          <span className="text-sm font-medium text-slate-600">Employer match</span>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {MATCH_PRESETS.map(m => (
              <button
                key={m}
                aria-pressed={matchRate === m}
                onClick={() => setMatchRate(m)}
                className={`min-h-11 rounded-lg border px-2 py-2 text-sm font-medium transition-colors ${
                  matchRate === m
                    ? 'border-brand bg-brand text-white'
                    : 'border-slate-300 text-slate-700 hover:border-slate-400'
                }`}
              >
                {m === 0 ? 'None' : `${m * 100}%`}
              </button>
            ))}
          </div>
          {matchRate > 0 && (
            <p className="mt-2 text-xs text-slate-500">
              This example assumes no cap. Employers often limit matching to a share of your salary.
            </p>
          )}
        </div>
      </section>

      {/* Order is fixed by the spec: the intimidating numbers land before the reassuring one. */}
      <section className="retirement-results" aria-label="Retirement forecast" aria-live="polite">
      <ResultCard
        emphasis="hero"
        label={`First monthly withdrawal at age ${safeRetirementAge}`}
        nominal={r.firstWithdrawal}
        todaysDollars={desiredIncome}
        caption={`${years} years of ${(INFLATION * 100).toFixed(1)}% inflation. That is your first month's withdrawal.`}
      />

      <ResultCard
        label="Lump sum you need at retirement"
        nominal={r.lumpSum}
        todaysDollars={toTodaysDollars(r.lumpSum, years)}
        caption="Enough to draw a rising income to 85 and leave 10% behind."
      />

      <ResultCard
        label="Save this much per month, starting now"
        nominal={r.firstContribution}
        todaysDollars={r.firstContribution}
        caption={`Rising ${(INFLATION * 100).toFixed(1)}% a year to ${usd(r.finalContribution)} by age ${safeRetirementAge - 1}.`}
      />

      {matchRate > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <ResultCard label="You pay" nominal={r.personalContribution} />
          <ResultCard label="Employer pays" nominal={r.employerContribution} />
        </div>
      )}

      </section>
      </div>
      <section className="source-breakdown">
        <h2 className="text-sm font-semibold text-slate-700">Where the money comes from</h2>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500">Total deposits</p>
            <p className="text-xl font-semibold tabular-nums">{usd(r.totalContributed)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">You end up with</p>
            <p className="text-xl font-semibold tabular-nums">{usd(r.lumpSum)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Compounding adds {usd(Math.round(r.lumpSum) - Math.round(r.totalContributed))} to the deposits.
        </p>
      </section>

      <div className="retirement-extra">
      <RetirementCharts input={input} />
      <AssumptionsPanel />

      <FormulaToggle>
        <pre>
{`i  = ${RETURN_POST}/12          monthly return in retirement
ip = ${RETURN_PRE}/12         monthly return while saving
g  = ${1 + INFLATION}^(1/12) - 1  monthly inflation
N  = ${r.monthsSaving} months saving
n  = ${r.monthsDrawing} months drawing down

P   = ${desiredIncome} x ${1 + INFLATION}^${years} = ${Math.round(r.firstWithdrawal)}
PV  = P / (i - g) x [1 - ((1+g)/(1+i))^n]
L   = PV / (1 - 0.10/(1+i)^n) = ${Math.round(r.lumpSum)}
FV  = [(1+ip)^N - (1+g)^N] / (ip - g)
PMT = L / FV = ${Math.round(r.firstContribution)}`}
        </pre>
      </FormulaToggle>

      </div>
      {code ? (
        <>
          <button
            onClick={submit}
            disabled={status === 'sending' || status === 'sent'}
            className="mt-6 w-full rounded-xl bg-brand py-4 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark disabled:bg-slate-400"
          >
            {status === 'sent'
              ? 'Sent to the class results'
              : status === 'sending'
                ? 'Sending...'
                : 'Send my answer to the class'}
          </button>
          {status === 'sent' && (
            <p className="mt-4 text-center text-sm text-slate-500">
              Anonymous. Change anything above and send again to update your answer.
            </p>
          )}
          {status === 'error' && <p className="text-center text-sm text-red-600">{error}</p>}
          <p className="text-center text-sm text-slate-500">
            Want to keep playing with this later?{' '}
            <Link href="/retirement" className="font-medium text-brand underline underline-offset-4">
              Open the practice version
            </Link>
            , no session code needed.
          </p>
        </>
      ) : (
        <p className="text-center text-sm text-slate-500">
          Change anything above and the numbers update instantly. Nothing is saved or sent.
        </p>
      )}
    </main>
  )
}
