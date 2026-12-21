'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'
import { SESSION_CODE_ALPHABET } from '@/lib/session-code'

const links = [
  ['/retirement', 'Retirement'],
  ['/rentbuy', 'Rent or buy'],
  ['/demo', 'Class demo'],
  ['/instructor', 'For instructors'],
] as const

// No institutional logos. An instructor's text label always takes precedence.
export function SiteHeader({ label }: { label?: string | null }) {
  const path = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const inClass = /^\/(s|d|q|survey)\//.test(path)
  return (
    <header className="site-bar">
      <div className="site-nav tvm-width">
        <Link href="/" className="site-title">{label || 'Time Value of Money'}</Link>
        {!inClass && !label && (
          <nav aria-label="Teaching tools">
            {links.map(([href, title]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{title}</Link>)}
          </nav>
        )}
        {!inClass && !label && <button className="join" onClick={() => dialog.current?.showModal()}>Join class</button>}
      </div>
      <dialog ref={dialog} className="join-box" aria-labelledby="join-title">
        <form onSubmit={event => {
          event.preventDefault()
          const code = String(new FormData(event.currentTarget).get('code')).toUpperCase()
          if (code.length === 6 && [...code].every(c => SESSION_CODE_ALPHABET.includes(c))) {
            window.location.assign('/s/' + code)
          }
        }}>
          <h2 id="join-title">Join a class session</h2>
          <label>Enter the six characters on the projector.
            <input name="code" required placeholder="ABC234" autoComplete="off" autoCapitalize="characters"
              maxLength={6} pattern={'[' + SESSION_CODE_ALPHABET + SESSION_CODE_ALPHABET.toLowerCase() + ']{6}'}
              title="Use six letters or digits, excluding 0, 1, I, L and O." />
          </label>
          <div className="join-actions">
            <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="tvm-button">Join class</button>
          </div>
        </form>
      </dialog>
    </header>
  )
}
