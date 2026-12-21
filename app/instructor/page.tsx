'use client'

import { useState } from 'react'
import QRCode from 'qrcode'
import { SiteHeader } from '@/components/SiteHeader'
import { MAX_SESSION_LABEL } from '@/lib/validation'

import Link from 'next/link'
import { instructorTokenKey } from '@/lib/instructor'

export default function InstructorPage() {
  const [code, setCode] = useState('')
  const [qr, setQr] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [label, setLabel] = useState('')

  async function start() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ label }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok || !body?.code) {
        setError(body?.error ?? `Could not start a session (${res.status})`)
        return
      }
      // Build the QR before committing the code, so a double-click can never
      // project session B's code above session A's QR.
      const dataUrl = await QRCode.toDataURL(`${location.origin}/s/${body.code}`, {
        width: 640,
        margin: 1,
      })
      try {
        sessionStorage.setItem(instructorTokenKey(body.code), body.instructorToken)
      } catch {
        // Private mode. The session still works; only the close button is lost.
      }
      setQr(dataUrl)
      setCode(body.code)
    } catch {
      setError('Could not reach the server')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <SiteHeader label={code ? label : null} />
      <main className="tvm-width instruct">
        <header className="page-intro"><div><h1>{code ? "Join the class" : "Lead a class session"}</h1><p>{code ? "Scan the QR code or enter the session code under Join class." : "Compare anonymous retirement plans with your students."}</p></div></header>
        {!code ? (
          <div className="session-pair">
            <section className="session-form">
              <h2>Retirement calculator</h2>
            <p>Start a session to get a QR code and a six-character code. Project either one for your class.</p>
            {/* Free text, not an uploaded image. A public tool that rendered an
                instructor-supplied logo URL would serve arbitrary remote images
                from this domain to anyone holding a session code. */}
            <label className="mt-6 block text-left">
              <span className="text-sm font-medium text-slate-700">
                Your class or school name (optional)
              </span>
              <input
                value={label}
                onChange={e => setLabel(e.target.value)}
                maxLength={MAX_SESSION_LABEL}
                placeholder="e.g. Business Mathematics, Section 2"
                className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-3 text-lg text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-tint"
              />
              <span className="mt-1 block text-xs text-slate-500">
                Shown in the header to the students who join this session.
              </span>
            </label>
            <button
              onClick={start}
              disabled={pending}
              className="tvm-button mt-6 w-full"
            >
              {pending ? 'Starting...' : 'Start a class session'}
            </button>
            {error && <div role="alert" className="mt-4 text-red-700">{error}</div>}
            <p className="fine-print">Answers are accepted for four hours or until you close the session. Results expire after seven days.</p>
            </section>
            <section className="session-example">
              <h2>Rehearse with a sample class</h2>
              <p>Use 24 fictional answers. Change the retirement age for the whole class and compare the new monthly deposits.</p>
              <Link href="/demo" className="tvm-button secondary">Explore class demo</Link>
            </section>
          </div>
        ) : (
          <div className="session-code space-y-4 text-center">

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Join this retirement session" className="mx-auto w-full max-w-80" />
            <p className="font-mono text-4xl sm:text-7xl font-bold tracking-widest text-brand">{code}</p>
            <a
              href={`/d/${code}`}
              className="inline-block rounded-xl border-2 border-brand px-6 py-3 text-lg font-semibold text-brand transition-colors hover:bg-brand-tint"
            >
              Open the results dashboard
            </a>
            <p className="text-sm text-slate-500">
              Open the dashboard in this tab so you can close the session when you finish.
            </p>
          </div>
        )}
      </main>
    </>
  )
}
