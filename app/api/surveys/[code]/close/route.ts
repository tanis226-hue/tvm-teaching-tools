import { NextResponse } from 'next/server'
import { closeSurvey } from '@/lib/db'

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const token = ((await req.json().catch(() => null)) as { instructorToken?: unknown } | null)
    ?.instructorToken
  if (typeof token !== 'string') {
    return NextResponse.json({ error: 'Missing instructor token' }, { status: 400 })
  }
  try {
    return (await closeSurvey(code, token))
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: 'Not authorized' }, { status: 403 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
