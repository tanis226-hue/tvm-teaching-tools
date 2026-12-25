'use client'

import { use, useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { SiteHeader } from '@/components/SiteHeader'
import { readSurveyToken } from '@/lib/survey-client'

const POLL_MS = 8_000
// Same reason as the class dashboard: an abandoned projector tab would keep
// Neon awake and burn the monthly free compute.
const MAX_POLL_MS = 3 * 60 * 60 * 1000

export default function SurveyPresenterPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = use(params)
  const code = rawCode.toUpperCase()
  const [qr, setQr] = useState('')
  const [title, setTitle] = useState('')
  const [label, setLabel] = useState<string | null>(null)
  const [count, setCount] = useState<number | null>(null)
  const [closed, setClosed] = useState(false)
  const [error, setError] = useState('')
  const [stopped, setStopped] = useState(false)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    setToken(readSurveyToken(code))
    QRCode.toDataURL(`${location.origin}/q/${code}`, { width: 640, margin: 1 }).then(setQr)
  }, [code])

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/surveys/${code}`)
      const body = await res.json().catch(() => null)
      if (res.ok && body) {
        setTitle(body.title)
        setLabel(body.label ?? null)
        setCount(body.count)
        setClosed(body.closed)
        setError('')
      } else {
        setError(body?.error ?? `Could not load the survey (${res.status})`)
      }
    } catch {
      setError('Could not reach the server')
    }
  }, [code])

  useEffect(() => {
    if (stopped) return
    const startedAt = Date.now()
    load()
    const t = setInterval(() => {
      if (Date.now() - startedAt > MAX_POLL_MS) {
        setStopped(true)
        return
      }
      if (document.visibilityState === 'visible') load()
    }, POLL_MS)
    return () => clearInterval(t)
  }, [load, stopped])

  async function close() {
    if (!token) return
    if (!confirm('Close this survey? No more responses will be accepted, and it cannot be reopened.')) return
    const res = await fetch(`/api/surveys/${code}/close`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ instructorToken: token }),
    })
    if (res.ok) {
      setClosed(true)
      setStopped(true)
      load()
    } else {
      const body = await res.json().catch(() => null)
      setError(body?.error ?? `Could not close the survey (${res.status})`)
    }
  }

  return (
    <>
      <SiteHeader label={label} />
      <main className="mx-auto max-w-4xl px-6 py-8 text-center">
        <h1 className="text-4xl font-bold text-slate-900 sm:text-5xl">{title || ' '}</h1>

        {!closed && (
          <>
            <p className="mt-4 text-2xl text-slate-600">Scan to answer anonymously</p>
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="" className="mx-auto mt-4 w-80" />
            )}
            <p className="mt-2 font-mono text-6xl font-bold tracking-widest text-brand">{code}</p>
          </>
        )}

        <div className="mx-auto mt-8 max-w-sm rounded-2xl border-2 border-accent bg-accent-tint px-8 py-6">
          <p className="text-7xl font-bold tabular-nums text-slate-900" aria-live="polite">
            {count ?? '-'}
          </p>
          <p className="mt-1 text-xl text-slate-600">
            {count === 1 ? 'response completed' : 'responses completed'}
          </p>
        </div>

        {error && <p className="mt-4 text-xl text-red-600">{error}</p>}

        {closed && (
          <p className="mx-auto mt-6 max-w-xl rounded-2xl bg-brand p-4 text-xl font-semibold text-white">
            Survey closed. No further responses will be accepted.
          </p>
        )}

        {stopped && !closed && (
          <div className="mx-auto mt-6 max-w-xl rounded-2xl border-2 border-amber-500 bg-amber-50 p-4">
            <p className="text-amber-900">Live count paused to save database time.</p>
            <button
              onClick={() => setStopped(false)}
              className="mt-2 rounded-xl border-2 border-brand px-5 py-2 font-semibold text-brand hover:bg-brand-tint"
            >
              Resume
            </button>
          </div>
        )}

        {token && (
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a
              href={`/survey/${code}/answers`}
              target="_blank"
              className="rounded-xl border-2 border-brand px-5 py-2 font-semibold text-brand hover:bg-brand-tint"
            >
              View answers (private)
            </a>
            {!closed && (
              <button
                onClick={close}
                className="rounded-xl border-2 border-slate-400 px-5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close survey
              </button>
            )}
          </div>
        )}
      </main>
    </>
  )
}
