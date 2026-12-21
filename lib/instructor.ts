// The dashboard needs this to reach the close endpoint. sessionStorage, never
// the URL: the dashboard URL goes on a projector and into Netlify's logs.
export const instructorTokenKey = (code: string) => `tvm-instr-${code}`
