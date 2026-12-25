import { NextResponse } from 'next/server'
import { getSurvey, isSurveyInstructor, listSurveyAnswers } from '@/lib/db'

// POST so the token rides in the body, never in a URL that lands in logs.
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const token = ((await req.json().catch(() => null)) as { instructorToken?: unknown } | null)
    ?.instructorToken
  if (typeof token !== 'string') {
    return NextResponse.json({ error: 'Missing instructor token' }, { status: 400 })
  }
  try {
    if (!(await isSurveyInstructor(code, token))) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
    }
    const s = await getSurvey(code)
    if (!s) return NextResponse.json({ error: 'Unknown survey code' }, { status: 404 })
    return NextResponse.json({
      title: s.title,
      label: s.label,
      questions: s.questions,
      closed: s.closed_at !== null,
      answers: await listSurveyAnswers(s.id),
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
