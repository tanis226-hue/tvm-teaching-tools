import type { SubmissionRow } from './db'
import { solveRetirement } from './retirement'

// Fictional examples only. These figures are not derived from any classroom session.
// Each tuple holds starting age, retirement age and monthly income in today's dollars.
const examples = [
  [20, 65, 5000], [21, 63, 3400], [23, 70, 4100], [19, 67, 4500],
  [27, 63, 5500], [22, 65, 6000], [21, 60, 3500], [24, 68, 4900],
  [19, 60, 4500], [26, 62, 6000], [24, 58, 7600], [18, 65, 1700],
  [21, 72, 4700], [32, 65, 7900], [24, 62, 5500], [22, 67, 3200],
  [20, 68, 6300], [27, 70, 8200], [20, 65, 3000], [22, 61, 4800],
  [24, 56, 5100], [18, 70, 7400], [22, 66, 10500], [29, 60, 5500],
] as const

export type Adjustment = -5 | 0 | 5

export function exampleRows(change: Adjustment = 0): SubmissionRow[] {
  return examples.map(([currentAge, originalAge, desiredMonthlyIncome]) => {
    const retirementAge = originalAge + change
    const result = solveRetirement({ currentAge, retirementAge, desiredMonthlyIncome })
    return {
      current_age: currentAge, retirement_age: retirementAge,
      desired_income: desiredMonthlyIncome, match_rate: 0,
      first_withdrawal: result.firstWithdrawal, lump_sum: result.lumpSum,
      first_contribution: result.firstContribution, created_at: '2026-08-30T00:00:00Z',
    }
  })
}
