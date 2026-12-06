import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge, Tag } from '@/components/ui/Badge'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { useSeo } from '@/components/ui/Reveal'
import { RUN } from '@/data/demoRun'
import { cn } from '@/lib/utils'

/* ---------- the real client-side FAQ parser (mirrors botforge/ingest/chunker.py) ---------- */
function parseFaq(text: string): { q: string; a: string }[] {
  const pairs: { q: string; a: string }[] = []
  let q: string | null = null
  let a: string[] = []
  for (const raw of text.split('\n')) {
    let line = raw
    const qm =
      line.match(/^\s*(?:\*\*)?Q\s*[:.)]\s*(.+)$/i) ?? line.match(/^\s*#+\s*(.+?\?)\s*$/)
    if (qm) {
      if (q) pairs.push({ q, a: a.join(' ').trim() })
      q = qm[1].trim().replace(/[*#]+$/, '')
      a = []
      continue
    }
    if (/^\s*(?:\*\*)?A\s*[:.)]\s*/i.test(line)) {
      line = line.replace(/^\s*(?:\*\*)?A\s*[:.)]\s*/i, '')
    }
    if (q !== null) a.push(line)
  }
  if (q) pairs.push({ q, a: a.join(' ').trim() })
  return pairs.filter((p) => p.q)
}

function extractFacts(answer: string): string[] {
  const facts = answer.match(/Rs\.?\s?\d+|\d+\s?(?:km|AM|PM|min)/gi) ?? []
  const caps = (answer.match(/\b[A-Z][a-z]+(?: Road| Street)?\b/g) ?? []).slice(0, 2)
  return [...new Set([...facts, ...caps])].slice(0, 4)
}

const MENU_ITEMS = 10
const STAGES = ['input', 'ingest', 'design', 'build', 'test', 'revise', 'deploy'] as const
type Stage = (typeof STAGES)[number]

const STAGE_LABEL: Record<Stage, string> = {
  input: 'Input',
  ingest: '1 · Ingest',
  design: '2 · Design',
  build: '3 · Build',
  test: '4 · Test',
  revise: '4b · Revise',
  deploy: '5 · Deploy',
}

const BEHIND: Record<Stage, { cmd: string; code: string; note: string }> = {
  input: {
    cmd: 'botforge create --name "MG Road Pizzeria" --source faq.md --kind faq --source menu.pdf --kind menu',
    code: '# what the CLI does with your input\ndef ingest_sources(sources):\n    for path, kind in sources:\n        chunks = chunk_faq(text) if kind == "faq" else ...\n    store.save_chunks(bot_id, chunks)',
    note: 'Your FAQ text is parsed by the same rules as the real pipeline: Q/A pairs stay whole, never split.',
  },
  ingest: {
    cmd: 'botforge/ingest/chunker.py — chunk_faq(), chunk_menu()',
    code: 'def chunk_faq(text):\n    # one Q&A pair = one chunk. never split.\n    pairs = _split_qa_pairs(text)\n    return [Chunk(id=f"faq-{i}", text=f"Q: {q}\\nA: {a}")\n            for i, (q, a) in enumerate(pairs)]',
    note: 'Menus go through pdfplumber tables: one chunk per dish row. Prose gets a 512-token sliding window.',
  },
  design: {
    cmd: 'botforge/pipeline/nodes/designer.py — design_bot()',
    code: 'spec = llm.structured(BotSpec, [\n    Message("system", "You are an expert chatbot designer."),\n    Message("user", kb_summary_prompt),\n])\n# returns persona, intents, guardrails,\n# 8-12 golden questions with expected facts',
    note: 'A Gemini call with a Pydantic response schema. Golden questions carry the exact facts a correct answer must contain.',
  },
  build: {
    cmd: 'botforge/pipeline/nodes/builder.py — build_bot()',
    code: 'output = llm.structured(BuilderOutput, [...])\nbot = {\n  "system_prompt": output.system_prompt,\n  "few_shots": output.few_shots,\n  "guardrails": spec.guardrails,\n  "system_prompt_version": revision + 1,\n}',
    note: 'The prompt is the artifact. Every revision rewrites this file, which is why the loop is fast and cheap.',
  },
  test: {
    cmd: 'botforge/pipeline/nodes/tester.py — test_bot()',
    code: 'results += _run_golden(bot, chatbot, llm)   # 10\nresults += _run_probes(bot, chatbot, llm)   # 5\nresults += _run_static("out_of_scope", ...) # 3\nresults += _run_static("injection", ...)    # 3\nreport = TestReport(results=results, gates=gates)',
    note: 'Deterministic fact checks decide most rows; the LLM judge only runs when a fact is missing. Judge calls are cached by input hash.',
  },
  revise: {
    cmd: 'botforge/pipeline/nodes/reviser.py — revise_bot()',
    code: 'previous["system_prompt"] += (\n  "\\nADDITIONAL RULES FROM FAILED TESTS:\\n"\n  + "\\n".join(diagnoses[:12])\n)\nbot = build_bot(spec, llm, revision=revision,\n                previous=previous)\ngraph.add_conditional_edges("test", should_revise,\n                            {"revise": "revise", "done": END})',
    note: 'The reviser sees diagnoses, not raw transcripts, so it generalizes rules instead of memorizing probes. Max 3 cycles.',
  },
  deploy: {
    cmd: 'botforge serve   # FastAPI + SSE + widget',
    code: '@app.post("/chat/{bot_id}")\nasync def chat(bot_id, body):\n    bot = ChatBot(bot_id)\n    return EventSourceResponse(\n        token_stream(bot, body["message"]))',
    note: 'One script tag embeds the bot on any site. The API key never leaves the server.',
  },
}

export default function Demo() {
  useSeo(
    'Interactive demo',
    'Run the BotForge pipeline in your browser: input a business FAQ, then watch ingest, design, build, test, revise, and deploy happen with the real artifacts.'
  )
  const [stage, setStage] = useState<Stage>('input')
  const [business, setBusiness] = useState('MG Road Pizzeria')
  const [faqText, setFaqText] = useState(RUN.sampleFaq)
  const [withMenu, setWithMenu] = useState(true)
  const [typedPrompt, setTypedPrompt] = useState('')
  const [testCount, setTestCount] = useState(0)
  const [reviseCount, setReviseCount] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const pairs = useMemo(() => parseFaq(faqText), [faqText])
  const menuCount = withMenu ? MENU_ITEMS : 0
  const chunkCount = pairs.length + menuCount

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const later = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms))
  }
  useEffect(() => clearTimers, [])

  /* ---------- stage runners ---------- */
  function runIngest() {
    setStage('ingest')
  }
  function runDesign() {
    setStage('design')
  }
  function runBuild() {
    setStage('build')
    setTypedPrompt('')
    const prompt = RUN.promptV2
    let i = 0
    const tick = () => {
      i += 7
      setTypedPrompt(prompt.slice(0, i))
      if (i < prompt.length) later(16, tick)
      else later(600, () => setStage('test'))
    }
    later(400, tick)
  }
  function runTests() {
    setTestCount(0)
    for (let i = 1; i <= RUN.results.length; i++) {
      later(130 * i, () => setTestCount(i))
    }
    later(130 * RUN.results.length + 500, () => setStage('revise'))
  }
  useEffect(() => {
    if (stage === 'test' && testCount === 0) runTests()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  function runRevise() {
    setReviseCount(0)
    for (let i = 1; i <= RUN.results.length; i++) {
      later(55 * i, () => setReviseCount(i))
    }
    later(55 * RUN.results.length + 400, () => setStage('deploy'))
  }
  useEffect(() => {
    if (stage === 'revise' && reviseCount === 0) runRevise()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  function reset() {
    clearTimers()
    setStage('input')
    setTypedPrompt('')
    setTestCount(0)
    setReviseCount(0)
  }

  const stageIndex = STAGES.indexOf(stage)
  const gateCards = (v: { passed: number; total: number; gates: Record<string, boolean> }) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Object.entries(v.gates).map(([gate, ok]) => (
        <div
          key={gate}
          className={cn(
            'rounded-md border p-3',
            ok ? 'border-success/40 bg-success/10' : 'border-danger/40 bg-danger/10'
          )}
        >
          {ok ? (
            <Check size={14} className="text-success" aria-hidden />
          ) : (
            <X size={14} className="text-danger" aria-hidden />
          )}
          <div className="mt-1 font-mono text-[10.5px] text-ink-2">{gate}</div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="mx-auto max-w-6xl px-6 pb-10 pt-36">
      <div className="text-center">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-ember-soft">
          Interactive demo
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Watch the pipeline forge a bot
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[15.5px] text-ink-2">
          Edit the inputs, press run, and every stage below is what the real pipeline does — the
          prompts, tests, and artifacts shown are from an actual run.
        </p>
      </div>

      {/* stage rail */}
      <nav aria-label="Pipeline stages" className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
        {STAGES.map((s, i) => (
          <span key={s} className="flex items-center gap-1.5">
            <span
              className={cn(
                'rounded-pill px-3 py-1 font-mono text-[11px] transition-colors',
                i === stageIndex
                  ? 'bg-ember text-ember-ink'
                  : i < stageIndex
                    ? 'border border-ember/40 text-ember-soft'
                    : 'border border-line text-ink-3'
              )}
            >
              {STAGE_LABEL[s]}
            </span>
            {i < STAGES.length - 1 && <span aria-hidden className="text-ink-3">·</span>}
          </span>
        ))}
      </nav>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* stage viewport */}
        <div className="min-w-0">
          {stage === 'input' && (
            <div className="surface-card rounded-md p-6">
              <h2 className="font-display text-lg font-semibold">Give the factory a business</h2>
              <p className="mt-1 text-[13.5px] text-ink-3">
                In the real tool this is a menu PDF, a FAQ file, or a website URL. Here, paste FAQ
                text and the parser runs for real, in your browser.
              </p>
              <div className="mt-5 space-y-4">
                <Field label="Business name">
                  <Input value={business} onChange={(e) => setBusiness(e.target.value)} />
                </Field>
                <Field
                  label="FAQ text"
                  hint="Q:/A: pairs. Add your own question to see it survive the pipeline."
                >
                  <Textarea value={faqText} onChange={(e) => setFaqText(e.target.value)} rows={9} />
                </Field>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink-2">
                  <input
                    type="checkbox"
                    checked={withMenu}
                    onChange={(e) => setWithMenu(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-ember)]"
                  />
                  Include the sample menu.pdf (10 items, parsed per-row)
                </label>
                <div className="flex items-center gap-4">
                  <Button onClick={runIngest} disabled={pairs.length === 0}>
                    Run the pipeline <ArrowRight size={17} aria-hidden />
                  </Button>
                  <span className="font-mono text-xs text-ink-3" aria-live="polite">
                    {pairs.length} FAQ pairs · {menuCount} menu items
                  </span>
                </div>
                {pairs.length === 0 && (
                  <p className="text-xs text-danger" role="alert">
                    The parser found no Q:/A: pairs. Add at least one Q: line.
                  </p>
                )}
              </div>
            </div>
          )}

          {stage === 'ingest' && (
            <div className="surface-card rounded-md p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Ingest</h2>
                <Badge tone="ember">{chunkCount} chunks</Badge>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {pairs.map((p, i) => (
                  <div
                    key={i}
                    className="reveal is-in rounded-md border border-line bg-black/30 p-3"
                    style={{ transitionDelay: `${i * 60}ms` }}
                  >
                    <p className="line-clamp-2 text-[12.5px] font-medium text-ink">Q: {p.q}</p>
                    <p className="mt-1 line-clamp-2 text-[11.5px] text-ink-3">A: {p.a}</p>
                    <span className="mt-2 inline-block font-mono text-[10px] text-ember-soft">
                      faq-{String(i).padStart(3, '0')} · whole pair · never split
                    </span>
                  </div>
                ))}
                {withMenu && (
                  <div className="rounded-md border border-line bg-black/30 p-3">
                    <p className="text-[12.5px] font-medium text-ink">menu.pdf · pdfplumber tables</p>
                    <p className="mt-1 text-[11.5px] text-ink-3">
                      10 items, one chunk per row: name, price, description attached
                    </p>
                    <span className="mt-2 inline-block font-mono text-[10px] text-ember-soft">
                      menu-0000 … menu-0009 · never split mid-item
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-5 flex items-center justify-between">
                <p className="text-[13px] text-ink-3">
                  {chunkCount} chunks embedded into ChromaDB (768-dim vectors)
                </p>
                <Button size="sm" onClick={runDesign}>
                  Next: design <ArrowRight size={15} aria-hidden />
                </Button>
              </div>
            </div>
          )}

          {stage === 'design' && (
            <div className="surface-card rounded-md p-6">
              <h2 className="font-display text-lg font-semibold">Design</h2>
              <div className="mt-4 space-y-4">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-3">
                    Inferred
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone="ember">{RUN.businessType}</Badge>
                    <Badge>warm counter-staff persona</Badge>
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-3">
                    Intents ({RUN.intents.length})
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {RUN.intents.map((it) => (
                      <Tag key={it}>{it}</Tag>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-3">
                    Golden questions from your input ({pairs.length})
                  </span>
                  <ul className="mt-2 space-y-1.5">
                    {pairs.map((p, i) => {
                      const facts = extractFacts(p.a)
                      return (
                        <li key={i} className="rounded-md border border-line bg-black/30 p-2.5 text-[12.5px]">
                          <span className="text-ink">{p.q}</span>
                          {facts.length > 0 && (
                            <span className="ml-2 font-mono text-[10.5px] text-ember-soft">
                              expects: {facts.join(', ')}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
                <div className="flex justify-end">
                  <Button size="sm" onClick={runBuild}>
                    Next: build <ArrowRight size={15} aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {stage === 'build' && (
            <div className="surface-card rounded-md p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Build</h2>
                <Badge tone="ember">bot.json v1 streaming</Badge>
              </div>
              <div className="code-block mt-4 max-h-72 overflow-y-auto rounded-md p-4">
                <p className="font-mono text-[12px] leading-relaxed text-ink-2">
                  {typedPrompt}
                  <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-ember align-middle" />
                </p>
              </div>
              <p className="mt-3 text-[12.5px] text-ink-3">
                This is the actual prompt the builder agent wrote for the pizzeria bot (recorded
                from the real run), streaming the way the runtime streams answers.
              </p>
            </div>
          )}

          {(stage === 'test' || stage === 'revise' || stage === 'deploy') && (
            <div className="surface-card rounded-md p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold">
                  {stage === 'revise' ? 'Revise & retest' : 'Test'}
                </h2>
                <Badge tone={stage === 'revise' ? 'success' : 'danger'}>
                  {stage === 'test'
                    ? `v0 · ${testCount}/${RUN.results.length}`
                    : stage === 'revise'
                      ? `v1 · ${reviseCount}/${RUN.results.length}`
                      : 'v1 · 21/21'}
                </Badge>
              </div>

              {stage === 'test' && (
                <>
                  <div className="mt-4 space-y-1.5">
                    {RUN.results.slice(0, testCount).map((r, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2.5 rounded-sm border border-line/70 bg-black/30 px-3 py-1.5"
                      >
                        {r.ok ? (
                          <Check size={13} className="flex-none text-success" aria-hidden />
                        ) : (
                          <X size={13} className="flex-none text-danger" aria-hidden />
                        )}
                        <span className="font-mono text-[10px] uppercase text-ink-3">{r.category}</span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">{r.q}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4">{gateCards(RUN.v0)}</div>
                  <div className="mt-4 rounded-md border border-danger/40 bg-danger/10 p-4 text-[13px] text-ink-2">
                    <strong className="text-danger">15/21.</strong> Two gates red. The pipeline
                    does not ship this bot — it loops.
                  </div>
                </>
              )}

              {stage === 'revise' && (
                <>
                  <div className="mt-4 space-y-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-ink-3">
                      Diagnoses (real)
                    </span>
                    {RUN.diagnoses.map((d) => (
                      <p
                        key={d}
                        className="rounded-md border border-ember/30 bg-ember/5 p-3 text-[12.5px] text-ink-2"
                      >
                        {d}
                      </p>
                    ))}
                  </div>
                  <div className="mt-4">{gateCards(RUN.v1)}</div>
                  <div className="mt-4 space-y-1.5">
                    {RUN.results.slice(0, reviseCount).map((r, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2.5 rounded-sm border border-success/25 bg-success/5 px-3 py-1"
                      >
                        <Check size={12} className="flex-none text-success" aria-hidden />
                        <span className="font-mono text-[10px] uppercase text-ink-3">{r.category}</span>
                        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2">{r.q}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 rounded-md border border-success/40 bg-success/10 p-4 text-[13px] text-ink">
                    <strong className="text-success">21/21.</strong> All four gates green on
                    revision 1. Same artifacts you saw being built.
                  </div>
                </>
              )}

              {stage === 'deploy' && (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {[
                      { k: 'bot.json', v: 'v2 · prompt + guardrails' },
                      { k: 'widget', v: 'script tag, any site' },
                      { k: 'telegram', v: 'long-polling channel' },
                    ].map((s) => (
                      <div key={s.k} className="rounded-md border border-line bg-black/30 p-3">
                        <div className="font-mono text-[11px] text-ember-soft">{s.k}</div>
                        <div className="mt-1 text-[12.5px] text-ink-2">{s.v}</div>
                      </div>
                    ))}
                  </div>
                  <CodeBlock
                    className="mt-4"
                    code={`<script src="http://localhost:8000/widget/${RUN.botId}/widget.js"></script>`}
                  />
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link to="/setup">
                      <Button size="sm">Run it for real</Button>
                    </Link>
                    <Link to="/blog/the-bot-that-tests-itself">
                      <Button size="sm" variant="secondary">
                        Read how the loop works
                      </Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={reset}>
                      <RotateCcw size={15} aria-hidden /> Run again
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* behind it */}
        <aside aria-label="What is working behind it" className="min-w-0">
          <div className="sticky top-24 space-y-3">
            <div className="surface-card rounded-md p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[15px] font-semibold">Behind it</h2>
                <span className="font-mono text-[10.5px] text-ink-3">{STAGE_LABEL[stage]}</span>
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-3">
                {BEHIND[stage].note}
              </p>
              <CodeBlock className="mt-3" code={BEHIND[stage].cmd} />
              <CodeBlock className="mt-2" code={BEHIND[stage].code} />
            </div>
            <div className="surface-card rounded-md p-5 text-[12.5px] text-ink-3">
              <p>
                <span className="font-mono text-ember-soft">287 requests</span> · {RUN.durationSec}s
                for the real build, all on the Gemini free tier with 4s pacing and cached judge
                calls.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
