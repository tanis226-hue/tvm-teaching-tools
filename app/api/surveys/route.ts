import { NextResponse } from 'next/server'
import { createSurvey } from '@/lib/db'
import { surveyDefinitionSchema } from '@/lib/survey'
import { normalizeSessionLabel } from '@/lib/validation'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const parsed = surveyDefinitionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid survey' },
      { status: 400 },
    )
  }
  try {
    const label = normalizeSessionLabel((body as { label?: unknown }).label)
    return NextResponse.json(
      await createSurvey(parsed.data.title, parsed.data.questions, label),
      { status: 201 },
    )
  } catch {
    return NextResponse.json({ error: 'Could not create the survey' }, { status: 500 })
  }
}
