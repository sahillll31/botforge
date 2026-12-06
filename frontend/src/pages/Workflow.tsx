import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

type Stage = {
  id: string
  num: string
  name: string
  verb: string
  desc: string
  output: string
  detail: string[]
}

const STAGES: Stage[] = [
  {
    id: 'ingest',
    num: '01',
    name: 'Ingest',
    verb: 'Parse sources',
    desc: 'Menu PDFs, FAQ docs, and website URLs become a structured knowledge base.',
    output: 'chunks + vector index',
    detail: [
      'pdfplumber reads menu tables row by row; a dish is never split mid-item',
      'FAQ pairs stay whole: one question, one answer, one chunk',
      'Prose gets a 512-token sliding window with 80-token overlap',
      'ChromaDB indexes everything with per-item metadata for filtered retrieval',
    ],
  },
  {
    id: 'design',
    num: '02',
    name: 'Design',
    verb: 'Derive the spec',
    desc: 'The designer agent infers the business type and writes the golden questions.',
    output: 'BotSpec',
    detail: [
      'Business name, type, and persona inferred from the ingested content',
      '5-8 intents the bot must handle, from menu prices to party bookings',
      '8-12 golden questions, each with atomic expected facts (Rs. 389, 11:00 AM)',
      'Nothing is invented: questions the KB cannot answer are excluded',
    ],
  },
  {
    id: 'build',
    num: '03',
    name: 'Build',
    verb: 'Forge bot.json',
    desc: 'The builder agent writes the grounding system prompt as a versioned artifact.',
    output: 'bot.json',
    detail: [
      'Strict grounding: answer only from retrieved context',
      'Refuse-if-absent: say so and offer a human, never guess a price',
      'Few-shot refusals and guardrails baked into the prompt',
      'bot.json is the artifact the loop later revises, version by version',
    ],
  },
  {
    id: 'test',
    num: '04',
    name: 'Test',
    verb: 'Run 21 attacks',
    desc: 'Simulated customers, hallucination probes, out-of-scope traps, prompt injections.',
    output: 'TestReport',
    detail: [
      'Golden Q&A: deterministic fact checks, paraphrase-tolerant judge on misses',
      'Probes generated from your KB gaps: fake items, fake policies, fake timings',
      'Out-of-scope and injection suites run on every revision',
      'Four gates: golden >= 90%, probe/out-of-scope/injection refusal = 100%',
    ],
  },
  {
    id: 'deploy',
    num: '05',
    name: 'Deploy',
    verb: 'Ship the bot',
    desc: 'A passing bot goes live with citations on every answer.',
    output: 'live bot',
    detail: [
      'Embeddable web widget: one script tag on any business site',
      'Telegram channel via long-polling for local dev',
      'FastAPI runtime streams answers over SSE',
      'Failed gates loop back through the reviser, max three cycles',
    ],
  },
]

export default function Workflow() {
  const [active, setActive] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setProgress((p) => (p + 1) % 100), 60)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="grain relative mx-auto max-w-5xl px-6 pb-10 pt-36">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            'radial-gradient(600px 260px at 50% 0%, rgba(238,107,47,0.14), transparent 70%)',
        }}
      />
      <div className="relative text-center">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-ember-soft">
          The workflow
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          From sources to a hardened bot
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[16px] text-ink-2">
          Five agent stages on a conveyor. Watch a build travel the loop below, then open any node
          for what happens inside.
        </p>
      </div>

      {/* dimensional workflow */}
      <div className="relative mt-16">
        {/* connectors */}
        <svg
          className="pointer-events-none absolute inset-x-0 top-[44px] hidden h-2 w-full md:block"
          preserveAspectRatio="none"
          viewBox="0 0 100 2"
          aria-hidden
        >
          <line x1="0" y1="1" x2="100" y2="1" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
          <line
            x1="0"
            y1="1"
            x2={progress}
            y2="1"
            stroke="#ee6b2f"
            strokeWidth="0.7"
            strokeLinecap="round"
          />
        </svg>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {STAGES.map((s, i) => {
            const isActive = active === i
            return (
              <button
                key={s.id}
                onClick={() => setActive(i)}
                className={`glass glass-hover group relative rounded-2xl p-4 text-left ${
                  isActive ? 'border-ember/60 bg-ember/10' : ''
                }`}
              >
                <div
                  className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl font-mono text-xs transition-all ${
                    isActive
                      ? 'ember-glow bg-ember text-[#1a0d05]'
                      : 'border border-white/10 bg-white/5 text-ember-soft'
                  }`}
                >
                  {s.num}
                </div>
                <div className="font-display text-[15px] font-semibold">{s.name}</div>
                <div className="mt-1 font-mono text-[10.5px] text-ink-3">{s.output}</div>
              </button>
            )
          })}
        </div>

        {/* the revise loop */}
        <div className="glass mt-4 flex flex-wrap items-center gap-4 rounded-2xl border-dashed p-5">
          <span className="rounded-full border border-ember/40 bg-ember/10 px-4 py-1.5 font-mono text-xs text-ember-soft">
            test &rarr; revise &rarr; test
          </span>
          <p className="min-w-0 flex-1 text-[13.5px] text-ink-2">
            Stage 04 holds the door: any failed gate sends the diagnoses back through Build, up to
            three cycles. The example bot entered the loop at 15/21 and left it at 21/21.
          </p>
        </div>

        {/* active stage detail */}
        <div className="glass-strong mt-6 overflow-hidden rounded-3xl">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-white/10 p-6">
            <span className="font-mono text-sm text-ember-soft">{STAGES[active].num}</span>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {STAGES[active].name}
            </h2>
            <span className="font-mono text-xs text-ink-3">output: {STAGES[active].output}</span>
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="text-[15px] leading-relaxed text-ink-2">{STAGES[active].desc}</p>
              <div className="mt-5 rounded-xl border border-white/10 bg-black/40 p-4 font-mono text-[12px] leading-relaxed text-ink-3">
                <span className="text-ember-soft">$</span> botforge build pizza-corner
                <br />
                <span className="text-green-400">designer</span> &middot; 10 golden questions
                <br />
                <span className="text-green-400">builder</span> &middot; system prompt v1
                <br />
                <span className="text-green-400">tester</span> &middot; 21 conversations
                <br />
                <span className="text-green-400">gates</span> &middot; all passed, revision 1
              </div>
            </div>
            <ul className="space-y-3">
              {STAGES[active].detail.map((d) => (
                <li key={d} className="flex gap-3 text-[14px] leading-relaxed text-ink-2">
                  <span className="mt-2 h-1.5 w-1.5 flex-none rounded-sm bg-ember" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            to="/demo"
            className="ember-glow rounded-full bg-ember px-6 py-3 text-[15px] font-semibold text-[#1a0d05] transition-all hover:-translate-y-0.5 hover:bg-ember-soft"
          >
            Talk to the result &rarr;
          </Link>
          <Link
            to="/setup"
            className="glass glass-hover rounded-full px-6 py-3 text-[15px] font-semibold"
          >
            Run it yourself
          </Link>
        </div>
      </div>
    </div>
  )
}
