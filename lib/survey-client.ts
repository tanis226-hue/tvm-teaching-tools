// localStorage, not sessionStorage: a survey may stay open for a day, so the
// presenter needs to get back to its answers after closing the tab. Never the
// URL: the presenter URL goes on a projector and into Netlify's logs.
export const surveyTokenKey = (code: string) => `tvm-survey-token-${code.toUpperCase()}`

export function readSurveyToken(code: string): string | null {
  try {
    return localStorage.getItem(surveyTokenKey(code))
  } catch {
    return null
  }
}
