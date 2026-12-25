import { z } from 'zod'

export const MAX_QUESTIONS = 20
export const MAX_PROMPT = 200
export const MAX_OPTIONS = 10
export const MAX_OPTION = 80
export const MAX_TITLE = 100
export const MAX_TEXT_ANSWER = 500
export const RATING_MIN = 1
export const RATING_MAX = 5

const clean = (s: string) => s.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim()
const line = (max: number) => z.string().transform(clean).pipe(z.string().min(1).max(max))

export const questionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('choice'),
    prompt: line(MAX_PROMPT),
    options: z
      .array(line(MAX_OPTION))
      .min(2, 'A multiple choice question needs at least two options')
      .max(MAX_OPTIONS)
      .refine(o => new Set(o).size === o.length, 'Options must be different'),
  }),
  z.object({ type: z.literal('rating'), prompt: line(MAX_PROMPT) }),
  z.object({ type: z.literal('text'), prompt: line(MAX_PROMPT) }),
])

export type Question = z.infer<typeof questionSchema>

export const surveyDefinitionSchema = z.object({
  title: line(MAX_TITLE),
  questions: z.array(questionSchema).min(1, 'Add at least one question').max(MAX_QUESTIONS),
})

// Written from the student's side of the room. Nothing here asks for grade,
// major, age or anything else that could single someone out in a small class.
export const SEMESTER_TEMPLATE: { title: string; questions: Question[] } = {
  title: 'End-of-semester feedback',
  questions: [
    { type: 'rating', prompt: 'Overall, how would you rate this course?' },
    { type: 'rating', prompt: 'How clearly did the instructor explain new concepts?' },
    { type: 'rating', prompt: 'How organized was the course (schedule, materials, expectations)?' },
    { type: 'rating', prompt: 'How comfortable did you feel asking questions, in or outside of class?' },
    { type: 'rating', prompt: 'How fair was the grading?' },
    { type: 'rating', prompt: 'How helpful was the feedback you got on your work?' },
    { type: 'rating', prompt: 'How much did the in-class examples and calculators help you understand the material?' },
    { type: 'rating', prompt: 'How much do you feel you learned in this course?' },
    {
      type: 'choice',
      prompt: 'The pace of the course was...',
      options: ['Too slow', 'A little slow', 'About right', 'A little fast', 'Too fast'],
    },
    {
      type: 'choice',
      prompt: 'Compared to your other courses, the workload was...',
      options: ['Lighter', 'About the same', 'Heavier'],
    },
    {
      type: 'choice',
      prompt: 'What helped you learn the most?',
      options: [
        'Lectures',
        'Worked examples in class',
        'Homework',
        'Online tools and calculators',
        'Office hours',
        'Studying with classmates',
      ],
    },
    {
      type: 'choice',
      prompt: 'Would you recommend this instructor to a friend?',
      options: ['Yes', 'Maybe', 'No'],
    },
    { type: 'text', prompt: 'What is one thing the instructor should keep doing?' },
    { type: 'text', prompt: 'What is one thing the instructor should change or stop doing?' },
    { type: 'text', prompt: 'Was there a topic you wish we had spent more time on?' },
    { type: 'text', prompt: 'Anything else you want the instructor to know?' },
  ],
}

// Choice answers are the option index, not its text, so a CSV stays stable and
// an answer can only ever be one of the options the instructor wrote. Text
// questions are optional; the others are required.
export type Answer = number | string | null

export function validateAnswers(questions: Question[], raw: unknown): Answer[] | string {
  if (!Array.isArray(raw) || raw.length !== questions.length) return 'Answer every question'
  const out: Answer[] = []
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    const a = raw[i]
    if (q.type === 'choice') {
      if (!Number.isInteger(a) || a < 0 || a >= q.options.length) return `Question ${i + 1} needs an answer`
      out.push(a)
    } else if (q.type === 'rating') {
      if (!Number.isInteger(a) || a < RATING_MIN || a > RATING_MAX) return `Question ${i + 1} needs a rating`
      out.push(a)
    } else {
      if (a === null || a === undefined || a === '') {
        out.push(null)
        continue
      }
      if (typeof a !== 'string') return `Question ${i + 1} must be text`
      const t = a.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, MAX_TEXT_ANSWER)
      out.push(t.length ? t : null)
    }
  }
  return out
}

function csvCell(v: string) {
  // A leading = + - @ makes Excel evaluate the cell as a formula.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function responsesToCsv(questions: Question[], rows: Answer[][]): string {
  const header = questions.map(q => csvCell(q.prompt)).join(',')
  const body = rows.map(r =>
    questions
      .map((q, i) => {
        const a = r[i]
        if (a === null || a === undefined) return ''
        if (q.type === 'choice') return csvCell(q.options[a as number] ?? '')
        return csvCell(String(a))
      })
      .join(','),
  )
  return [header, ...body].join('\r\n') + '\r\n'
}
