import AgenticFactory3D, { type StationId } from '@/components/ui/agentic-factory-3d'
import { useEffect, useState } from 'react'

const STEPS: {
  id: StationId
  num: string
  title: string
  desc: string
  output: string
}[] = [
  {
    id: 'ingest',
    num: '01',
    title: 'Ingest',
    desc: 'Feed it a menu PDF, a FAQ doc, or a website URL. The parser keeps every FAQ pair whole, reads menu tables per item, and slides a window only over real prose. Nothing is chunked blindly.',
    output: 'chunks + vector index',
  },
  {
    id: 'design',
    num: '02',
    title: 'Design',
    desc: 'The designer agent reads the knowledge base and infers the business type, persona, intents, and 8-12 golden questions with the exact facts a correct answer must contain.',
    output: 'BotSpec',
  },
  {
    id: 'build',
    num: '03',
    title: 'Build',
    desc: 'The builder agent writes the grounding system prompt, few-shot refusals, and guardrails as a versioned bot.json. This artifact is what the loop later revises.',
    output: 'bot.json',
  },
  {
    id: 'test',
    num: '04',
    title: 'Test',
    desc: 'The tester runs simulated customers against the bot: golden questions, hallucination probes for things the business does not offer, out-of-scope traps, and prompt injections. Four gates must pass.',
    output: 'TestReport',
  },
  {
    id: 'deploy',
    num: '05',
    title: 'Deploy',
    desc: 'A passed bot goes live on an embeddable web widget and Telegram, streaming answers with citations. Failed gates loop back through the reviser, up to three times.',
    output: 'live bot',
  },
]

export default function App() {
  const [active, setActive] = useState<StationId | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 60)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    document.title = 'BotForge - a chatbot that builds, tests, and hardens itself'
  }, [])

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <section className="relative h-screen min-h-[640px] w-full overflow-hidden">
        <div className="absolute inset-0">
          <AgenticFactory3D height="100%" embed onStation={setActive} />
        </div>
        <div
          className={`absolute inset-y-0 left-0 z-10 flex w-full flex-col justify-center px-6 transition-opacity duration-700 sm:w-[42%] sm:px-12 ${ready ? 'opacity-100' : 'opacity-0'}`}
        >
          <span className="mb-5 font-mono text-xs uppercase tracking-[0.18em] text-ember-soft">
            Agentic chatbot factory
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            A chatbot that builds, tests, and{' '}
            <span className="text-ember-soft">hardens itself</span>.
          </h1>
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-2">
            Feed it a menu, a FAQ, or a website. The agent pipeline on the right designs a chatbot,
            attacks it with adversarial conversations, and revises it until every quality gate
            passes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#pipeline"
              className="rounded-full bg-ember px-6 py-3 text-[15px] font-semibold text-[#1a0d05] transition-colors hover:bg-ember-soft"
            >
              How the pipeline works
            </a>
            <a
              href="https://github.com/sahillll31/trainchat"
              className="rounded-full border border-line px-6 py-3 text-[15px] font-semibold text-ink transition-colors hover:border-ink-3"
            >
              View source
            </a>
          </div>
        </div>
      </section>

      <section id="pipeline" className="mx-auto max-w-5xl px-6 py-24">
        <span className="mb-3 block font-mono text-xs uppercase tracking-[0.14em] text-ink-3">
          The pipeline, station by station
        </span>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Click a station. This is what each one does.
        </h2>
        <p className="mt-4 max-w-2xl text-ink-2">
          Spin the machine above, hover a station, or switch to "One build" to watch an order travel
          the full loop. Here is the same journey in words.
        </p>
        <div className="mt-12 space-y-3">
          {STEPS.map((s) => {
            const open = active === s.id
            return (
              <button
                key={s.id}
                onClick={() => setActive(open ? null : s.id)}
                className={`block w-full rounded-xl border p-5 text-left transition-colors sm:p-6 ${
                  open
                    ? 'border-ember/50 bg-ember/10'
                    : 'border-line bg-surface hover:border-ink-3'
                }`}
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-sm text-ember-soft">{s.num}</span>
                  <span className="font-display text-lg font-semibold">{s.title}</span>
                  <span className="ml-auto font-mono text-xs text-ink-3">{s.output}</span>
                </div>
                <p
                  className={`grid transition-all duration-300 text-[14.5px] leading-relaxed text-ink-2 ${
                    open ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <span className="overflow-hidden">{s.desc}</span>
                </p>
              </button>
            )
          })}
        </div>
        <p className="mt-10 rounded-xl border border-dashed border-ember/40 bg-ember/5 p-5 text-[14px] text-ink-2">
          <span className="font-mono text-ember-soft">test &rarr; revise &rarr; test</span> — failed
          a gate? The reviser rebuilds the prompt from the failure diagnosis and the loop runs
          again, capped at three revisions. The example bot went 15/21 to 21/21 on its first
          revision.
        </p>
      </section>

      <footer className="border-t border-line/60 px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 text-sm text-ink-3">
          <span>agentic chatbot factory · built by sahillll31</span>
          <a
            href="https://github.com/sahillll31/trainchat"
            className="font-mono text-xs hover:text-ink"
          >
            github.com/sahillll31/trainchat
          </a>
        </div>
      </footer>
    </main>
  )
}
