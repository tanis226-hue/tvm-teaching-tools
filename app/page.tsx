import Link from 'next/link'
import { SiteHeader } from '@/components/SiteHeader'
import { GrowthLab } from '@/components/GrowthLab'

const calculators = [
  {
    href: '/retirement', title: 'Retirement calculator',
    body: 'Turn a monthly income goal into a savings target. Compare employer matches and see where growth comes from.',
    icon: 'M3 21h18M5 17v-4m5 4v-7m5 7V8m5 9V4M3 9l5-5 5 1 7-3',
  },
  {
    href: '/rentbuy', title: 'Rent or buy?',
    body: 'Compare the same housing budget over time. Change the down payment, rent or mortgage term and find the break-even year.',
    icon: 'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7',
  },
]

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="tvm-width home">
        <GrowthLab />
        <section className="home-lessons">
          <h2>Try the calculators</h2>
          <div className="lessons">
            {calculators.map(tool => (
              <Link key={tool.href} href={tool.href}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tool.icon}/></svg>
                <div><h3>{tool.title}</h3><p>{tool.body}</p></div>
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </section>
        <section className="class-invite">
          <div>
            <h2>Bring it to class</h2>
            <p>Explore 24 sample responses, run a retirement exercise or write your own survey.</p>
          </div>
          <div className="class-links">
            <Link href="/demo" className="tvm-button">Try class demo</Link>
            <Link href="/instructor" className="tvm-button secondary">Start a session</Link>
            <Link href="/survey" className="tvm-button secondary">Create a survey</Link>
          </div>
        </section>
      </main>
    </>
  )
}
