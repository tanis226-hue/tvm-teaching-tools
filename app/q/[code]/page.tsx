'use client'

import { use, useEffect, useState } from 'react'
import { SiteHeader } from '@/components/SiteHeader'
import { getDeviceHash } from '@/lib/device'
import { MAX_TEXT_ANSWER, RATING_MAX, RATING_MIN, type Answer, type Question } from '@/lib/survey'

type Survey = { title: string; label: string | null; questions: Question[]; closed: boolean }

const doneKey = (code: string) => `tvm-survey-done-${code}`

export default function TakeSurveyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = use(params)
  const code = rawCode.toUpperCase()
  const [survey, setSurvey] = useState<Survey | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem(doneKey(code))) setDone(true)
    } catch {}
    fetch(`/api/surveys/${code}`)
      .then(async res => {
        const body = await res.json().catch(() => null)
        if (res.ok && body) {
          setSurvey(body)
          setAnswers(body.questions.map(() => null))
        } else setLoadError(body?.error ?? 'Could not load this survey')
      })
      .catch(() => setLoadError('Could not reach the server'))
  }, [code])

  const set = (i: number, a: Answer) => setAnswers(as => as.map((x, j) => (j === i ? a : x)))

  async function submit() {
    if (!survey || pending) return
    const missing = survey.questions.findIndex((q, i) => q.type !== 'text' && answers[i] === null)
    if (missing >= 0) {
      setError(`Question ${missing + 1} needs an answer`)
      return
    }
    setPending(true)
    setError('')
    try {
      const res = await fetch(`/api/surveys/${code}/respond`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ deviceHash: getDeviceHash(code), answers }),
      })
      const body = await res.json().catch(() => null)
      if (res.ok) {
        try {
          localStorage.setItem(doneKey(code), '1')
        } catch {}
        setDone(true)
        window.scrollTo(0, 0)
      } else setError(body?.error ?? `Could not submit (${res.status})`)
    } catch {
      setError('Could not reach the server')
    } finally {
      setPending(false)
    }
  }

  const choiceBtn = (on: boolean) =>
    `rounded-xl border-2 px-4 py-3 text-left text-base font-medium transition-colors ${
      on ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-brand'
    }`

  return (
    <>
      <SiteHeader label={survey?.label} />
      <main className="mx-auto max-w-xl px-5 py-8">
        {loadError && <p className="py-16 text-center text-lg text-red-600">{loadError}</p>}
        {survey && (
          <>
            <h1 className="text-3xl font-bold text-slate-900">{survey.title}</h1>
            <p className="mt-2 text-sm text-slate-500">
              No sign-in required. Leave names, emails and other identifying details out of your answers.
            </p>

            {done ? (
              <div className="mt-8 rounded-2xl border-2 border-accent bg-accent-tint p-6 text-center">
                <p className="text-2xl font-semibold text-slate-900">Thanks, you&apos;re counted.</p>
                {!survey.closed && (
                  <button
                    onClick={() => setDone(false)}
                    className="mt-4 text-sm font-medium text-brand underline"
                  >
                    Change my answers
                  </button>
                )}
              </div>
            ) : survey.closed ? (
              <p className="mt-8 rounded-2xl bg-slate-100 p-6 text-center text-lg text-slate-700">
                This survey is closed.
              </p>
            ) : (
              <>
                <ol className="mt-6 space-y-6">
                  {survey.questions.map((q, i) => (
                    <li key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="font-semibold text-slate-900">
                        {i + 1}. {q.prompt}
                        {q.type === 'text' && (
                          <span className="ml-1 font-normal text-slate-500">(optional)</span>
                        )}
                      </p>
                      {q.type === 'choice' && (
                        <div className="mt-3 grid gap-2" role="radiogroup">
                          {q.options.map((o, k) => (
                            <button
                              key={k}
                              role="radio"
                              aria-checked={answers[i] === k}
                              onClick={() => set(i, k)}
                              className={choiceBtn(answers[i] === k)}
                            >
                              {o}
                            </button>
                          ))}
                        </div>
                      )}
                      {q.type === 'rating' && (
                        <>
                          <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup">
                            {Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, k) => RATING_MIN + k).map(n => (
                              <button
                                key={n}
                                role="radio"
                                aria-checked={answers[i] === n}
                                onClick={() => set(i, n)}
                                className={`${choiceBtn(answers[i] === n)} text-center text-xl`}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                          <div className="mt-1 flex justify-between text-xs text-slate-500">
                            <span>Low</span>
                            <span>High</span>
                          </div>
                        </>
                      )}
                      {q.type === 'text' && (
                        <textarea
                          value={(answers[i] as string | null) ?? ''}
                          onChange={e => set(i, e.target.value)}
                          maxLength={MAX_TEXT_ANSWER}
                          rows={3}
                          aria-label={q.prompt}
                          className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-tint"
                        />
                      )}
                    </li>
                  ))}
                </ol>
                {error && <p className="mt-4 text-center text-red-600">{error}</p>}
                <button
                  onClick={submit}
                  disabled={pending}
                  className="mt-6 w-full rounded-xl bg-brand py-4 text-xl font-semibold text-white shadow-sm hover:bg-brand-dark disabled:bg-slate-400"
                >
                  {pending ? 'Sending...' : 'Submit'}
                </button>
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}
