import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AgenticFactory3D from '@/components/ui/agentic-factory-3d'

const PROOF = [
  { num: '21/21', label: 'adversarial tests passed on the live example bot', accent: true },
  { num: '4', label: 'provider backends: Gemini, OpenAI, Ollama, switchable' },
  { num: '~\u20B90', label: 'marginal cost per build on the free tier' },
  { num: '0', label: 'hallucinated answers allowed through the gates' },
]

const FEATURES = [
  {
    title: 'Structure-aware ingestion',
    desc: 'Menu PDFs parsed per item, FAQ pairs stored whole, prose windows only where prose exists. Nothing is chunked blindly.',
    wide: true,
    code: 'menu_item  Margherita | Rs. 199 | never split\nfaq        Q&A pairs stored whole, one chunk each\nprose      512-token window, 80-token overlap',
  },
  {
    title: 'Grounded answers, cited',
    desc: 'Every answer cites the retrieved chunk it came from. If it is not in the knowledge base, the bot says so.',
    points: ['Prices quoted exactly', 'Refuse-if-absent policy', 'Source chips on replies'],
  },
  {
    title: 'Adversarial self-testing',
    desc: 'Hallucination probes generated from your own KB gaps, out-of-scope traps, prompt injections. Deterministic checks first, judge only when unsure.',
  },
  {
    title: 'Provider-agnostic',
    desc: 'One environment variable moves the whole stack between Gemini free tier, OpenAI, or fully local Ollama.',
    code: 'LLM_PROVIDER=gemini   # free tier\nLLM_PROVIDER=openai   # gpt-5-mini\nLLM_PROVIDER=ollama   # qwen3.5, offline',
  },
]

export default function Home() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 60)
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <section className="relative h-screen min-h-[660px] w-full overflow-hidden">
        <div className="absolute inset-0">
          <AgenticFactory3D height="100%" embed />
        </div>
        <div
          className={`absolute inset-y-0 left-0 z-10 flex w-full flex-col justify-center px-6 transition-opacity duration-700 sm:w-[42%] sm:px-12 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ember-soft backdrop-blur-md">
            Agentic chatbot factory
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[56px]">
            A chatbot that builds, tests, and <span className="text-ember-soft">hardens itself</span>.
          </h1>
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-2">
            Feed it a menu, a FAQ, or a website. The agent pipeline designs a chatbot, attacks it
            with adversarial conversations, and revises it until every quality gate passes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/demo"
              className="ember-glow rounded-full bg-ember px-6 py-3 text-[15px] font-semibold text-[#1a0d05] transition-all hover:-translate-y-0.5 hover:bg-ember-soft"
            >
              Talk to the bot &rarr;
            </Link>
            <Link
              to="/workflow"
              className="glass glass-hover rounded-full px-6 py-3 text-[15px] font-semibold text-ink"
            >
              See the workflow
            </Link>
          </div>
        </div>
      </section>

      <section className="px-6">
        <div className="glass mx-auto grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-3xl lg:grid-cols-4">
          {PROOF.map((p) => (
            <div key={p.num} className="p-6">
              <div className={`font-mono text-2xl font-semibold ${p.accent ? 'text-ember-soft' : 'text-ink'}`}>
                {p.num}
              </div>
              <div className="mt-1.5 text-[12.5px] leading-snug text-ink-3">{p.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-24">
        <span className="mb-3 block font-mono text-xs uppercase tracking-[0.14em] text-ink-3">
          Why it is different
        </span>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Built for the parts other builders get wrong
        </h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className={`glass glass-hover rounded-2xl p-6 ${f.wide ? 'sm:col-span-2' : ''}`}>
              <h3 className="font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{f.desc}</p>
              {f.code && (
                <pre className="code-block mt-4 overflow-x-auto rounded-xl p-4 font-mono text-[12px] leading-relaxed text-ink-2">
                  {f.code}
                </pre>
              )}
              {f.points && (
                <ul className="mt-4 space-y-2">
                  {f.points.map((pt) => (
                    <li key={pt} className="flex items-center gap-2.5 text-[13.5px] text-ink-2">
                      <span className="h-1.5 w-1.5 rounded-sm bg-ember" />
                      {pt}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
        <div className="glass mt-6 rounded-2xl border-dashed p-6">
          <span className="font-mono text-sm text-ember-soft">test &rarr; revise &rarr; test</span>
          <p className="mt-2 text-[14px] text-ink-2">
            Failed a gate? The reviser rebuilds the prompt from the failure diagnosis and the loop
            runs again, capped at three revisions. The example bot went 15/21 to 21/21 on its first
            revision.
          </p>
        </div>
      </section>
    </>
  )
}
