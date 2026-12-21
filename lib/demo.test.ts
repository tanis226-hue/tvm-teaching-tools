import { describe, expect, it } from 'vitest'
import { exampleRows } from './demo'
import { median } from './stats'
import { solveRetirement } from './retirement'

describe('classroom preview', () => {
  it('uses the exact class example and 24 reproducible anonymous responses', () => {
    const rows = exampleRows()
    expect(rows).toHaveLength(24)
    expect(rows).toEqual(exampleRows())
    expect(rows[0].first_contribution).toBe(solveRetirement({currentAge:20, retirementAge:65, desiredMonthlyIncome:5000}).firstContribution)
  })
  it('holds income goals fixed when changing the retirement age of the class', () => {
    const sets = [exampleRows(-5), exampleRows(), exampleRows(5)]
    for (const set of sets) {
      expect(set.map(r => r.desired_income)).toEqual(sets[1].map(r => r.desired_income))
      expect(set.every(r => r.retirement_age >= 45 && r.retirement_age <= 80)).toBe(true)
    }
    const medians = sets.map(rows => median(rows.map(r => r.first_contribution)))
    expect(medians[0]).toBeGreaterThan(medians[1])
    expect(medians[1]).toBeGreaterThan(medians[2])
  })
})
