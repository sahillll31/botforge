import { NavLink, Link } from 'react-router-dom'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/workflow', label: 'Workflow' },
  { to: '/demo', label: 'Demo' },
  { to: '/setup', label: 'Setup' },
]

export default function Navbar() {
  return (
    <nav className="fixed inset-x-0 top-0 z-50">
      <div className="glass-strong mx-auto mt-4 flex max-w-4xl items-center gap-2 rounded-full px-3 py-2">
        <Link to="/" className="flex items-center gap-2 pl-2 pr-4 font-display text-[15px] font-bold tracking-tight">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="#ee6b2f" />
          </svg>
          BotForge
        </Link>
        <div className="ml-auto flex items-center gap-1">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 text-[13.5px] font-medium transition-colors ${
                  isActive ? 'bg-ember text-[#1a0d05]' : 'text-ink-2 hover:text-ink'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          <a
            href="https://github.com/sahillll31/trainchat"
            target="_blank"
            rel="noopener"
            aria-label="GitHub repository"
            className="ml-1 rounded-full border border-white/10 p-2 text-ink-2 transition-colors hover:border-ember/50 hover:text-ink"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.15c-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.05.78 2.12v3.14c0 .3.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
            </svg>
          </a>
        </div>
      </div>
    </nav>
  )
}
