import { NextResponse } from 'next/server'
import { countSurveyResponses, getSurvey } from '@/lib/db'

// Public: the questions and the completed count. Never the answers.
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params
    const s = await getSurvey(code)
    if (!s) return NextResponse.json({ error: 'Unknown survey code' }, { status: 404 })
    return NextResponse.json({
      title: s.title,
      label: s.label,
      questions: s.questions,
      closed: s.closed_at !== null,
      count: await countSurveyResponses(s.id),
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
