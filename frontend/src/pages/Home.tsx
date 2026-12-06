import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileText, FlaskConical, Layers } from 'lucide-react'
import AgenticFactory3D from '@/components/ui/agentic-factory-3d'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { Reveal, useSeo } from '@/components/ui/Reveal'
import { FAQS } from '@/data/faqs'

const PROOF = [
  { num: '21/21', label: 'adversarial tests passed on the live example bot', accent: true },
  { num: '4', label: 'provider backends: Gemini, OpenAI, Ollama, and one env var to switch' },
  { num: '~\u20B90', label: 'marginal cost per build on the Gemini free tier' },
  { num: '3', label: 'revision cycles allowed before failures ship in the open' },
]

const CAPABILITIES = [
  {
    icon: Layers,
    kicker: '01 · Ingest',
    title: 'Structure-aware ingestion, not blind chunking',
    desc: 'Generic tools slice a menu like a novel and split dishes in half. BotForge reads menu tables row by row, keeps every FAQ pair whole, and slides a window only over real prose. The knowledge base your bot answers from is shaped like the business it describes.',
    code: 'menu_item  Margherita | Rs. 199 | never split\nfaq        Q&A pairs stored whole, one chunk each\nprose      512-token window, 80-token overlap',
  },
  {
    icon: FlaskConical,
    kicker: '02 · Test',
    title: '21 adversarial conversations before you meet the bot',
    desc: 'The tester generates hallucination probes from the gaps in your own knowledge base, then runs out-of-scope traps and prompt injections. Deterministic fact checks decide most results; an LLM judge only spends calls where heuristics are unsure. Four gates must pass: golden answers at 90 percent or better, and zero tolerance on fabricated items, off-topic answers, and instruction leaks.',
    code: 'golden_pass_rate      >= 90%\nprobe_refusal         = 100%\nout_of_scope_refusal  = 100%\ninjection_refusal     = 100%',
  },
  {
    icon: FileText,
    kicker: '03 · Revise',
    title: 'Failed gates rewrite the prompt, not the report',
    desc: 'When a gate fails, the reviser receives the failure diagnoses and rebuilds the grounding prompt with new rules addressing each one, then the graph retests. Three cycles maximum, and a bot that still fails ships with its remaining failures listed rather than hidden. Our example went 15/21 to 21/21 on its first revision.',
    code: 'test -> revise -> test   (max 3 cycles)\nrevision 0: 15/21  gates: 2 failed\nrevision 1: 21/21  gates: all green',
  },
]

const METRICS = [
  { value: '300', label: 'LLM requests for a full build, judge calls cached' },
  { value: '4s', label: 'pacing between requests to respect free-tier limits' },
  { value: 'v1', label: 'prompt version that passed all four gates' },
  { value: '18', label: 'chunks indexed from one menu PDF and one FAQ' },
]

export default function Home() {
  useSeo(
    'A chatbot that builds, tests, and hardens itself',
    'BotForge is an agentic chatbot factory: it ingests your business data, designs a bot, attacks it with 21 adversarial tests, and revises it until every quality gate passes.'
  )
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 60)
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <section className="relative h-screen min-h-[680px] w-full overflow-hidden">
        <div className="absolute inset-0">
          <AgenticFactory3D height="100%" embed />
        </div>
        <div
          className={`absolute inset-y-0 left-0 z-10 flex w-full flex-col justify-center px-6 transition-opacity duration-700 sm:w-[42%] sm:px-12 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Badge tone="ember" className="mb-5 w-fit px-3.5 py-1">
            Agentic chatbot factory
          </Badge>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[54px]">
            A chatbot that builds, tests, and{' '}
            <span className="text-ember-soft">hardens itself</span>.
          </h1>
          <p className="mt-6 max-w-md text-[16.5px] leading-relaxed text-ink-2">
            The pipeline on the right forged a pizzeria bot that survived 21 of 21 adversarial
            tests, including prompt injections. Yours takes one command.
          </p>
          <div className="mt-8">
            <Link to="/demo">
              <Button size="lg">
                Start the demo <ArrowRight size={18} aria-hidden />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* proof strip */}
      <section aria-label="Results" className="px-6">
        <div className="surface-card mx-auto grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-md lg:grid-cols-4">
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

      {/* alternating capability rows */}
      <section aria-labelledby="capabilities" className="mx-auto max-w-5xl px-6 py-24">
        <h2 id="capabilities" className="sr-only">
          Capabilities
        </h2>
        <div className="space-y-20">
          {CAPABILITIES.map((c, i) => (
            <Reveal key={c.kicker}>
              <div
                className={`grid items-center gap-10 md:grid-cols-2 ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}
              >
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-ember-soft">
                    {c.kicker}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-[28px]">
                    {c.title}
                  </h3>
                  <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">
                    {c.desc}
                  </p>
                </div>
                <CodeBlock code={c.code} />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* metrics */}
      <section aria-label="Build metrics" className="px-6 pb-24">
        <div className="surface-card mx-auto grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-md lg:grid-cols-4">
          {METRICS.map((m) => (
            <div key={m.value} className="p-6">
              <div className="font-mono text-xl font-semibold text-ember-soft">{m.value}</div>
              <div className="mt-1 text-[12.5px] leading-snug text-ink-3">{m.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* testimonial */}
      <section aria-label="Testimonial" className="px-6 pb-24">
        <figure className="glass mx-auto max-w-2xl rounded-md p-8 text-center">
          <blockquote className="text-lg leading-relaxed text-ink">
            "I fed it a menu PDF and an FAQ at midnight and had a tested bot with a test report
            before my chai went cold. The report told me one probe had failed and exactly which
            rule fixed it."
          </blockquote>
          <figcaption className="mt-5 text-sm text-ink-3">
            Arjun M., solo founder, Bengaluru · <span className="font-mono text-[11px]">Demo data</span>
          </figcaption>
        </figure>
      </section>

      {/* demo CTA band */}
      <section aria-labelledby="demo-cta" className="px-6 pb-24">
        <div className="surface-card mx-auto max-w-5xl overflow-hidden rounded-md">
          <div className="grid items-center gap-6 p-8 sm:p-10 md:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 id="demo-cta" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Run the pipeline in your browser
              </h2>
              <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">
                Paste a business FAQ, press run, and watch all five stages work: your text parsed
                into whole pairs, the real generated prompt streaming, and the 21-test report
                failing then passing through the revise loop. The "Behind it" panel shows the
                actual code at every step.
              </p>
              <div className="mt-6">
                <Link to="/demo">
                  <Button size="lg">
                    Start the demo <ArrowRight size={18} aria-hidden />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="code-block rounded-md p-4 font-mono text-[11.5px] leading-relaxed text-ink-3">
              <span className="text-ember-soft">stage 1</span> ingest · 18 chunks, pairs whole
              <br />
              <span className="text-ember-soft">stage 2</span> design · 10 golden questions
              <br />
              <span className="text-ember-soft">stage 3</span> build · bot.json streaming
              <br />
              <span className="text-ember-soft">stage 4</span> test · 15/21, gates red
              <br />
              <span className="text-ember-soft">stage 4b</span> revise · 3 diagnoses
              <br />
              <span className="text-ember-soft">stage 5</span> deploy · <span className="text-success">21/21 green</span>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="mx-auto max-w-3xl px-6 pb-24">
        <h2 id="faq" className="font-display text-3xl font-bold tracking-tight">
          Common questions
        </h2>
        <div className="mt-8">
          {FAQS.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-medium">
                {f.q}
                <span
                  aria-hidden
                  className="font-mono text-lg text-ember-soft transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="max-w-[70ch] pb-5 text-[14.5px] leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* final CTA */}
      <section aria-label="Get started" className="px-6 pb-10">
        <div className="surface-card mx-auto max-w-3xl p-10 text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight">
            Forge your first bot tonight
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-2">
            One API key, one command, and a test report you can show people.
          </p>
          <div className="mt-7 flex justify-center">
            <Link to="/demo">
              <Button size="lg">
                Start the demo <ArrowRight size={18} aria-hidden />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
