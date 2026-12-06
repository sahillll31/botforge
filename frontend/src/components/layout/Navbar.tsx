import { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/blog', label: 'Blog' },
  { to: '/docs', label: 'Docs' },
  { to: '/about', label: 'About' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuButton.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-40">
      <div className="glass-strong mx-auto mt-4 flex h-14 max-w-4xl items-center gap-2 rounded-pill px-3">
        <Link to="/" className="flex min-h-11 items-center gap-2 rounded-pill pl-2 pr-3 font-display text-[15px] font-bold tracking-tight">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-ember">
            <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="currentColor" />
          </svg>
          BotForge
        </Link>
        <div className="ml-auto hidden items-center gap-0.5 md:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center rounded-pill px-4 text-[13.5px] font-medium transition-colors',
                  isActive ? 'text-ember-soft' : 'text-ink-2 hover:text-ink'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
          <Link
            to="/signup"
            className="ml-2 flex min-h-11 items-center rounded-pill bg-ember px-5 text-[13.5px] font-semibold text-ember-ink transition-colors hover:bg-ember-soft"
          >
            Start free
          </Link>
        </div>
        <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-pill text-ink-2 hover:text-ink md:hidden"
        >
          {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="glass-strong mx-auto mt-2 max-w-4xl rounded-md p-2 md:hidden">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center rounded-sm px-4 text-[15px] font-medium transition-colors',
                  isActive ? 'bg-ember/10 text-ember-soft' : 'text-ink-2 hover:bg-white/5 hover:text-ink'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate('/signup')
            }}
            className="mt-1 flex min-h-11 w-full items-center justify-center rounded-sm bg-ember text-[15px] font-semibold text-ember-ink"
          >
            Start free
          </button>
        </div>
      )}
    </nav>
  )
}
