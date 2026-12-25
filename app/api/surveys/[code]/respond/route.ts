import { NextResponse } from 'next/server'
import { getSurvey, upsertSurveyResponse } from '@/lib/db'
import { validateAnswers } from '@/lib/survey'

// Longer than a class session's four hours: a survey may be left up for a day.
const SURVEY_MAX_AGE_MS = 24 * 60 * 60 * 1000

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const body = (await req.json().catch(() => null)) as
    | { deviceHash?: unknown; answers?: unknown }
    | null
  const deviceHash = body?.deviceHash
  if (typeof deviceHash !== 'string' || deviceHash.length < 8 || deviceHash.length > 128) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  try {
    const s = await getSurvey(code)
    if (!s) return NextResponse.json({ error: 'Unknown survey code' }, { status: 404 })
    if (s.closed_at) return NextResponse.json({ error: 'This survey is closed' }, { status: 409 })
    if (Date.now() - new Date(s.created_at).getTime() > SURVEY_MAX_AGE_MS) {
      return NextResponse.json({ error: 'This survey has expired' }, { status: 409 })
    }

    const answers = validateAnswers(s.questions, body?.answers)
    if (typeof answers === 'string') return NextResponse.json({ error: answers }, { status: 400 })

    if (!(await upsertSurveyResponse(s.id, deviceHash, answers))) {
      return NextResponse.json(
        { error: 'This survey has reached its response limit' },
        { status: 429 },
      )
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
