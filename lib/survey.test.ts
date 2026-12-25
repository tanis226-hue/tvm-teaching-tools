import { describe, it, expect } from 'vitest'
import {
  SEMESTER_TEMPLATE,
  surveyDefinitionSchema,
  validateAnswers,
  responsesToCsv,
  type Question,
} from './survey'

const qs: Question[] = [
  { type: 'choice', prompt: 'Favorite?', options: ['A', 'B', 'C'] },
  { type: 'rating', prompt: 'How useful?' },
  { type: 'text', prompt: 'Anything else?' },
]

describe('survey definition', () => {
  it('accepts the three question types', () => {
    expect(surveyDefinitionSchema.safeParse({ title: 'Feedback', questions: qs }).success).toBe(true)
  })

  it.each([
    ['no questions', { title: 'T', questions: [] }],
    ['empty title', { title: '  ', questions: qs }],
    ['one option', { title: 'T', questions: [{ type: 'choice', prompt: 'x', options: ['A'] }] }],
    ['duplicate options', { title: 'T', questions: [{ type: 'choice', prompt: 'x', options: ['A', 'A'] }] }],
    ['unknown type', { title: 'T', questions: [{ type: 'email', prompt: 'x' }] }],
  ])('rejects %s', (_, def) => {
    expect(surveyDefinitionSchema.safeParse(def).success).toBe(false)
  })

  it('ships a semester template that passes its own validation', () => {
    expect(surveyDefinitionSchema.safeParse(SEMESTER_TEMPLATE).success).toBe(true)
  })

  it('collapses pasted newlines in prompts', () => {
    const r = surveyDefinitionSchema.parse({ title: 'T', questions: [{ type: 'text', prompt: 'a\n\nb' }] })
    expect(r.questions[0].prompt).toBe('a b')
  })
})

describe('answers', () => {
  it('accepts a full answer and an empty optional text', () => {
    expect(validateAnswers(qs, [1, 5, 'great'])).toEqual([1, 5, 'great'])
    expect(validateAnswers(qs, [0, 1, ''])).toEqual([0, 1, null])
  })

  it.each([
    ['wrong length', [1, 5]],
    ['choice out of range', [3, 5, null]],
    ['missing choice', [null, 5, null]],
    ['rating out of range', [0, 6, null]],
    ['fractional rating', [0, 2.5, null]],
    ['not an array', { 0: 1 }],
  ])('rejects %s', (_, a) => {
    expect(typeof validateAnswers(qs, a)).toBe('string')
  })

  it('caps free text length', () => {
    const r = validateAnswers(qs, [0, 3, 'x'.repeat(2000)]) as string[]
    expect(r[2].length).toBe(500)
  })
})

describe('csv', () => {
  it('writes option text, quotes commas and neutralizes formulas', () => {
    const csv = responsesToCsv(qs, [[2, 4, 'yes, really'], [0, 1, '=HYPERLINK("x")'], [1, 3, null]])
    expect(csv.split('\r\n')).toEqual([
      'Favorite?,How useful?,Anything else?',
      'C,4,"yes, really"',
      `A,1,"'=HYPERLINK(""x"")"`,
      'B,3,',
      '',
    ])
  })
})
