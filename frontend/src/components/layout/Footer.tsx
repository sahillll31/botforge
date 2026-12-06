import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="relative mt-24 px-6 pb-10">
      <div className="glass mx-auto max-w-5xl rounded-3xl p-8 sm:p-10">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" fill="#ee6b2f" />
              </svg>
              BotForge
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-3">
              An agentic chatbot factory. Feed it a business, get back a bot that refuses to
              hallucinate.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px] text-ink-3">
              {['python 3.14', 'langgraph', 'chromadb', 'fastapi', 'three.js'].map((t) => (
                <span key={t} className="rounded-full border border-white/10 px-2.5 py-1">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h4 className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3">
              Project
            </h4>
            {[
              { to: '/workflow', label: 'The pipeline' },
              { to: '/demo', label: 'Live demo' },
              { to: '/setup', label: 'Setup guide' },
            ].map((l) => (
              <Link key={l.to} to={l.to} className="block py-1.5 text-sm text-ink-2 hover:text-ink">
                {l.label}
              </Link>
            ))}
            <a
              href="https://github.com/sahillll31/trainchat"
              className="block py-1.5 text-sm text-ink-2 hover:text-ink"
            >
              GitHub
            </a>
          </div>
          <div>
            <h4 className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3">
              Proof
            </h4>
            <div className="space-y-2 text-sm text-ink-2">
              <p>
                <span className="font-mono text-ember-soft">21/21</span> gates passed
              </p>
              <p>
                <span className="font-mono text-ember-soft">4</span> provider backends
              </p>
              <p>
                <span className="font-mono text-ember-soft">~&#8377;0</span> per build
              </p>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-ink-3">
          <span>
            Built by{' '}
            <a
              href="https://github.com/sahillll31"
              className="text-ink-2 hover:text-ink"
            >
              sahillll31
            </a>
          </span>
          <span className="font-mono">MIT license · machine tested, not the fine-tuned kind</span>
        </div>
      </div>
    </footer>
  )
}
