'use client'

import { use, useEffect, useState } from 'react'
import { SiteHeader } from '@/components/SiteHeader'
import { RATING_MAX, RATING_MIN, responsesToCsv, type Answer, type Question } from '@/lib/survey'
import { readSurveyToken } from '@/lib/survey-client'

type Data = { title: string; label: string | null; questions: Question[]; answers: Answer[][] }

function Summary({ q, i, answers }: { q: Question; i: number; answers: Answer[][] }) {
  const col = answers.map(a => a[i]).filter(a => a !== null && a !== undefined)
  if (q.type === 'text') {
    const texts = col as string[]
    return texts.length === 0 ? (
      <p className="text-slate-400">No written answers.</p>
    ) : (
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {texts.map((t, k) => (
          <li key={k} className="rounded-lg bg-slate-50 px-3 py-2 text-slate-800">
            {t}
          </li>
        ))}
      </ul>
    )
  }
  const labels =
    q.type === 'choice'
      ? q.options
      : Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, k) => String(RATING_MIN + k))
  const tallies = labels.map((_, k) =>
    col.filter(a => (q.type === 'choice' ? a === k : a === RATING_MIN + k)).length,
  )
  const max = Math.max(1, ...tallies)
  const mean =
    q.type === 'rating' && col.length
      ? (col as number[]).reduce((s, n) => s + n, 0) / col.length
      : null
  return (
    <div className="space-y-2">
      {labels.map((l, k) => (
        <div key={k} className="grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-3">
          <span className="truncate text-slate-700" title={l}>
            {l}
          </span>
          <div className="h-6 rounded bg-slate-100">
            <div className="h-6 rounded bg-accent" style={{ width: `${(tallies[k] / max) * 100}%` }} />
          </div>
          <span className="text-right tabular-nums text-slate-700">{tallies[k]}</span>
        </div>
      ))}
      {mean !== null && (
        <p className="pt-1 text-sm text-slate-500">Average {mean.toFixed(2)} of {RATING_MAX}</p>
      )}
    </div>
  )
}

export default function SurveyAnswersPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = use(params)
  const code = rawCode.toUpperCase()
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = readSurveyToken(code)
    if (!token) {
      setError('Answers are only visible in the browser that created this survey.')
      return
    }
    fetch(`/api/surveys/${code}/answers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ instructorToken: token }),
    })
      .then(async res => {
        const body = await res.json().catch(() => null)
        if (res.ok && body) setData(body)
        else setError(body?.error ?? `Could not load answers (${res.status})`)
      })
      .catch(() => setError('Could not reach the server'))
  }, [code])

  function download() {
    if (!data) return
    const blob = new Blob([responsesToCsv(data.questions, data.answers)], {
      type: 'text/csv;charset=utf-8',
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `survey-${code}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <SiteHeader label={data?.label} />
      <main className="mx-auto max-w-3xl px-6 py-8">
        {error && <p className="py-16 text-center text-xl text-red-600">{error}</p>}
        {data && (
          <>
            <header className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-900">{data.title}</h1>
                <p className="mt-1 text-slate-600">
                  {data.answers.length} {data.answers.length === 1 ? 'response' : 'responses'}
                </p>
              </div>
              <button
                onClick={download}
                disabled={data.answers.length === 0}
                className="rounded-xl bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark disabled:bg-slate-400"
              >
                Download CSV
              </button>
            </header>
            <p className="mt-2 text-sm text-slate-500">
              Responses are deleted 7 days after the survey was created. Download them before then.
            </p>
            <ol className="mt-6 space-y-5">
              {data.questions.map((q, i) => (
                <li key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 font-semibold text-slate-900">
                    {i + 1}. {q.prompt}
                  </h2>
                  <Summary q={q} i={i} answers={data.answers} />
                </li>
              ))}
            </ol>
          </>
        )}
      </main>
    </>
  )
}
