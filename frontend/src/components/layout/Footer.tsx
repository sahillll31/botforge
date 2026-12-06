import { Link } from 'react-router-dom'

const COLUMNS: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { to: '/features', label: 'Features' },
      { to: '/demo', label: 'Interactive demo' },
      { to: '/app', label: 'Dashboard' },
      { to: '/setup', label: 'Setup guide' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { to: '/docs', label: 'Docs' },
      { to: '/changelog', label: 'Changelog' },
      { to: '/blog', label: 'Blog' },
      { to: '/customers', label: 'Customers' },
    ],
  },
  {
    title: 'Company',
    links: [
      { to: '/about', label: 'About' },
      { to: '/contact', label: 'Contact' },
      {
        to: 'https://github.com/sahillll31/trainchat',
        label: 'GitHub',
      },
    ],
  },
  {
    title: 'Legal',
    links: [
      { to: '/privacy', label: 'Privacy' },
      { to: '/terms', label: 'Terms' },
      { to: '/styleguide', label: 'Styleguide' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="relative mt-24 px-6 pb-10">
      <div className="surface-card mx-auto max-w-5xl p-8 sm:p-10">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-ember">
                <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="currentColor" />
              </svg>
              BotForge
            </div>
            <p className="mt-3 max-w-[240px] text-sm leading-relaxed text-ink-3">
              Feed it a business, get back a chatbot that refuses to hallucinate.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ink-3">
                {col.title}
              </h3>
              {col.links.map((l) =>
                l.to.startsWith('http') ? (
                  <a
                    key={l.label}
                    href={l.to}
                    target="_blank"
                    rel="noopener"
                    className="block py-1.5 text-sm text-ink-2 hover:text-ink"
                  >
                    {l.label}
                  </a>
                ) : (
                  <Link key={l.label} to={l.to} className="block py-1.5 text-sm text-ink-2 hover:text-ink">
                    {l.label}
                  </Link>
                )
              )}
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-3">
          <span>
            Built by{' '}
            <a href="https://github.com/sahillll31" className="text-ink-2 hover:text-ink">
              sahillll31
            </a>
          </span>
          <span>
            MIT license · testimonials, customers, and plans are <strong>Demo data</strong>
          </span>
        </div>
      </div>
    </footer>
  )
}
