'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SiteHeader } from '@/components/SiteHeader'
import { MAX_SESSION_LABEL } from '@/lib/validation'
import {
  MAX_OPTION,
  MAX_PROMPT,
  MAX_QUESTIONS,
  MAX_TITLE,
  RATING_MAX,
  RATING_MIN,
  SEMESTER_TEMPLATE,
} from '@/lib/survey'
import { surveyTokenKey } from '@/lib/survey-client'

type Draft = { type: 'choice' | 'rating' | 'text'; prompt: string; options: string }

const TYPE_LABEL: Record<Draft['type'], string> = {
  choice: 'Multiple choice',
  rating: `Rating (${RATING_MIN}-${RATING_MAX})`,
  text: 'Short text (optional to answer)',
}

const blank = (): Draft => ({ type: 'choice', prompt: '', options: '' })

const input =
  'w-full rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-tint'

export default function NewSurveyPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [label, setLabel] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([blank()])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function applyTemplate() {
    const hasWork = title.trim() || drafts.some(d => d.prompt.trim() || d.options.trim())
    if (hasWork && !confirm('Replace your current questions with the end-of-semester template?')) return
    setTitle(SEMESTER_TEMPLATE.title)
    setDrafts(
      SEMESTER_TEMPLATE.questions.map(q => ({
        type: q.type,
        prompt: q.prompt,
        options: q.type === 'choice' ? q.options.join('\n') : '',
      })),
    )
  }

  const update = (i: number, patch: Partial<Draft>) =>
    setDrafts(ds => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)))

  async function create() {
    if (pending) return
    setPending(true)
    setError('')
    const questions = drafts.map(d =>
      d.type === 'choice'
        ? {
            type: d.type,
            prompt: d.prompt,
            options: d.options.split('\n').map(o => o.trim()).filter(Boolean),
          }
        : { type: d.type, prompt: d.prompt },
    )
    try {
      const res = await fetch('/api/surveys', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title, label, questions }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok || !body?.code) {
        setError(body?.error ?? `Could not create the survey (${res.status})`)
        return
      }
      try {
        localStorage.setItem(surveyTokenKey(body.code), body.instructorToken)
      } catch {
        setError('This browser could not save your access to the results. Enable site storage and create a new survey before sharing.')
        return
      }
      router.push(`/survey/${body.code}`)
    } catch {
      setError('Could not reach the server')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-4xl font-bold text-slate-900">Anonymous survey</h1>
        <p className="mt-2 text-slate-600">
          Write your questions, then project the QR code. The class sees the response count.
          Use a private browser profile. Anyone with access to this profile can view the answers.
          Avoid asking for names or other identifying details.
        </p>

        <button
          onClick={applyTemplate}
          className="mt-6 w-full rounded-2xl border-2 border-accent bg-accent-tint p-4 text-left transition-colors hover:border-accent-dark"
        >
          <span className="block font-semibold text-slate-900">
            Use the end-of-semester feedback template
          </span>
          <span className="mt-1 block text-sm text-slate-600">
            {SEMESTER_TEMPLATE.questions.length} questions on teaching, pace, grading and what
            to change, written from the student&apos;s point of view. Edit or remove any of them.
          </span>
        </button>

        <div className="mt-8 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Survey title</span>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={MAX_TITLE}
              placeholder="e.g. Mid-semester feedback"
              className={`mt-1 ${input}`}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              Your class or school name (optional)
            </span>
            <input
              value={label}
              onChange={e => setLabel(e.target.value)}
              maxLength={MAX_SESSION_LABEL}
              placeholder="e.g. MAT 1033, Prof. Rivera"
              className={`mt-1 ${input}`}
            />
          </label>
        </div>

        <ol className="mt-8 space-y-4">
          {drafts.map((d, i) => (
            <li key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-500">Question {i + 1}</span>
                {drafts.length > 1 && (
                  <button
                    onClick={() => setDrafts(ds => ds.filter((_, j) => j !== i))}
                    className="text-sm font-medium text-slate-500 hover:text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              <select
                value={d.type}
                onChange={e => update(i, { type: e.target.value as Draft['type'] })}
                className={`mt-2 ${input}`}
                aria-label={`Question ${i + 1} type`}
              >
                {(Object.keys(TYPE_LABEL) as Draft['type'][]).map(t => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
              <input
                value={d.prompt}
                onChange={e => update(i, { prompt: e.target.value })}
                maxLength={MAX_PROMPT}
                placeholder="Question text"
                aria-label={`Question ${i + 1} text`}
                className={`mt-3 ${input}`}
              />
              {d.type === 'choice' && (
                <textarea
                  value={d.options}
                  onChange={e => update(i, { options: e.target.value })}
                  rows={4}
                  placeholder={'One option per line\nYes\nNo\nNot sure'}
                  aria-label={`Question ${i + 1} options`}
                  className={`mt-3 ${input}`}
                />
              )}
              {d.type === 'choice' && (
                <p className="mt-1 text-xs text-slate-500">
                  2-10 options, one per line, up to {MAX_OPTION} characters each.
                </p>
              )}
            </li>
          ))}
        </ol>

        {drafts.length < MAX_QUESTIONS && (
          <button
            onClick={() => setDrafts(ds => [...ds, blank()])}
            className="mt-4 w-full rounded-xl border-2 border-dashed border-slate-300 py-3 font-semibold text-slate-600 hover:border-brand hover:text-brand"
          >
            + Add a question
          </button>
        )}

        {error && <p className="mt-6 text-center text-red-600">{error}</p>}

        <button
          onClick={create}
          disabled={pending}
          className="mt-6 w-full rounded-xl bg-brand px-8 py-4 text-xl font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark disabled:bg-slate-400"
        >
          {pending ? 'Creating...' : 'Create survey and show QR code'}
        </button>
      </main>
    </>
  )
}
