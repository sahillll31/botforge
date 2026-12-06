import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge, Avatar, Spinner, Skeleton, Tag } from '@/components/ui/Badge'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { Dialog } from '@/components/ui/Dialog'
import { Tabs } from '@/components/ui/Tabs'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { useSeo } from '@/components/ui/Reveal'

/* ---------- contrast math (values read from tokens at runtime) ---------- */
const TOKENS = [
  'canvas',
  'surface',
  'surface-2',
  'line',
  'line-strong',
  'ink',
  'ink-2',
  'ink-3',
  'ember',
  'ember-soft',
  'ember-deep',
  'ember-ink',
  'danger',
  'success',
  'focus',
] as const
type TokenName = (typeof TOKENS)[number]

function tokenValue(name: TokenName): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${name}`)
    .trim()
}

function lum(hex: string) {
  const n = hex.replace('#', '')
  if (n.length !== 6) return 0
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function ratio(fg: string, bg: string) {
  const l1 = lum(fg)
  const l2 = lum(bg)
  if (!l1 && !l2) return '—'
  return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2)
}

const CONTRAST_PAIRS: { name: string; fg: TokenName; bg: TokenName }[] = [
  { name: 'ink on canvas', fg: 'ink', bg: 'canvas' },
  { name: 'ink on surface', fg: 'ink', bg: 'surface' },
  { name: 'ink-2 on canvas', fg: 'ink-2', bg: 'canvas' },
  { name: 'ink-3 on canvas', fg: 'ink-3', bg: 'canvas' },
  { name: 'ember-soft on canvas', fg: 'ember-soft', bg: 'canvas' },
  { name: 'ember-ink on ember (buttons)', fg: 'ember-ink', bg: 'ember' },
  { name: 'danger on canvas', fg: 'danger', bg: 'canvas' },
  { name: 'success on canvas', fg: 'success', bg: 'canvas' },
]

const SPACING = ['--s-1', '--s-2', '--s-3', '--s-4', '--s-5', '--s-6', '--s-7', '--s-8']
const TYPE_SCALE = [
  { name: 'text-3xl', size: 'clamp(40px, 5vw, 56px)', sample: 'Hardens itself' },
  { name: 'text-2xl', size: '32px', sample: 'Gate report' },
  { name: 'text-xl', size: '24px', sample: 'Pipeline stage' },
  { name: 'text-lg', size: '20px', sample: 'Section heading' },
  { name: 'text-md', size: '16px', sample: 'Body copy at measure' },
  { name: 'text-sm', size: '14px', sample: 'Secondary text' },
  { name: 'text-xs', size: '12px', sample: 'Meta and labels' },
]

const DEMO_STATES = ['idle', 'loading', 'empty', 'error', 'success'] as const

export default function Styleguide() {
  useSeo('Styleguide', 'BotForge design system: tokens, components, states, effects, contrast.', true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [demoState, setDemoState] = useState<(typeof DEMO_STATES)[number]>('idle')

  return (
    <div className="mx-auto max-w-4xl px-6 pt-36 pb-10">
      <h1 className="font-display text-4xl font-bold tracking-tight">Styleguide</h1>
      <p className="mt-3 max-w-xl text-ink-2">
        Every token, component state, and effect in the system. Contrast ratios are computed in
        your browser at render time, not copied from a design file.
      </p>

      {/* state switcher */}
      <section aria-labelledby="sg-states" className="mt-12">
        <h2 id="sg-states" className="font-display text-xl font-bold">
          Async state switcher
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {DEMO_STATES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={demoState === s}
              onClick={() => setDemoState(s)}
              className={`min-h-9 rounded-pill px-4 text-[13px] font-medium transition-colors ${
                demoState === s ? 'bg-ember text-ember-ink' : 'border border-line-strong text-ink-2 hover:text-ink'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="surface-card mt-4 rounded-md p-6">
          {demoState === 'idle' && <p className="text-sm text-ink-2">Nothing requested yet. Press a stage above.</p>}
          {demoState === 'loading' && <Spinner label="Loading build report..." />}
          {demoState === 'empty' && (
            <EmptyState
              title="No builds yet"
              body="Run botforge build pizza-corner to forge the first bot and its test report will land here."
            />
          )}
          {demoState === 'error' && (
            <ErrorState
              body="The pipeline runner did not respond. The trace files in data/pizza-corner/trace/ may explain it."
              onRetry={() => setDemoState('idle')}
            />
          )}
          {demoState === 'success' && (
            <p className="flex items-center gap-2 text-sm text-success">
              <Loader2 size={15} className="animate-spin hidden" aria-hidden />
              21/21 gates passed at revision 1.
            </p>
          )}
        </div>
      </section>

      {/* color tokens + contrast */}
      <section aria-labelledby="sg-color" className="mt-14">
        <h2 id="sg-color" className="font-display text-xl font-bold">
          Color &amp; contrast
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TOKENS.map((name) => {
            const hex = tokenValue(name)
            return (
              <div key={name} className="surface-card overflow-hidden">
                <div className="h-14" style={{ background: hex }} />
                <div className="p-2.5">
                  <div className="text-[12px] font-medium">{name}</div>
                  <div className="font-mono text-[10.5px] text-ink-3">{hex}</div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="surface-card mt-4 overflow-x-auto rounded-md">
          <table className="w-full min-w-[420px] text-[13px]">
            <caption className="sr-only">Computed WCAG contrast ratios for text token pairs</caption>
            <thead>
              <tr className="border-b border-line text-left font-mono text-[11px] uppercase tracking-wider text-ink-3">
                <th scope="col" className="p-3 font-medium">Pair</th>
                <th scope="col" className="p-3 font-medium">Sample</th>
                <th scope="col" className="p-3 font-medium">Ratio</th>
                <th scope="col" className="p-3 font-medium">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {CONTRAST_PAIRS.map((p) => {
                const r = parseFloat(ratio(tokenValue(p.fg), tokenValue(p.bg)))
                const pass = r >= 4.5
                return (
                  <tr key={p.name} className="border-b border-line/60 last:border-0">
                    <td className="p-3 text-ink-2">{p.name}</td>
                    <td className="p-3">
                      <span
                        style={{ color: tokenValue(p.fg), background: tokenValue(p.bg) }}
                        className="rounded-sm px-2 py-0.5"
                      >
                        Aa 21/21
                      </span>
                    </td>
                    <td className="p-3 font-mono">{r.toFixed(2)}:1</td>
                    <td>
                      <Badge tone={pass ? 'success' : 'danger'}>
                        {pass ? `AA body${r >= 7 ? ' + AAA' : ''}` : 'large text only'}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* type */}
      <section aria-labelledby="sg-type" className="mt-14">
        <h2 id="sg-type" className="font-display text-xl font-bold">
          Type scale
        </h2>
        <p className="mt-2 text-sm text-ink-3">
          Space Grotesk for display (600/700), system-ui for body (400/500/600), ui-monospace for
          code only. Measure capped at 68ch.
        </p>
        <div className="mt-4 space-y-3">
          {TYPE_SCALE.map((t) => (
            <div key={t.name} className="surface-card flex flex-wrap items-baseline justify-between gap-2 p-4">
              <span style={{ fontSize: t.size, lineHeight: 1.15 }} className="font-display font-bold">
                {t.sample}
              </span>
              <span className="font-mono text-[11px] text-ink-3">
                {t.name} · {t.size}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* spacing + radius */}
      <section aria-labelledby="sg-space" className="mt-14">
        <h2 id="sg-space" className="font-display text-xl font-bold">
          Spacing &amp; radii
        </h2>
        <div className="mt-4 space-y-2">
          {SPACING.map((v) => (
            <div key={v} className="flex items-center gap-4">
              <span className="w-16 font-mono text-[11px] text-ink-3">{v}</span>
              <span className="h-4 rounded-sm bg-ember/60" style={{ width: `var(${v})` }} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4">
          {[
            ['radius-sm 6px', 'var(--radius-sm)'],
            ['radius-md 12px', 'var(--radius-md)'],
            ['radius-pill 999px', 'var(--radius-pill)'],
          ].map(([name, r]) => (
            <div key={name} className="surface-card p-4" style={{ borderRadius: r }}>
              <span className="font-mono text-[11px] text-ink-3">{name}</span>
              <div className="mt-2 h-10 w-24 bg-ember/30" style={{ borderRadius: r }} />
            </div>
          ))}
        </div>
      </section>

      {/* components */}
      <section aria-labelledby="sg-comp" className="mt-14">
        <h2 id="sg-comp" className="font-display text-xl font-bold">
          Components
        </h2>

        <h3 className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Buttons</h3>
        <div className="surface-card mt-3 flex flex-wrap items-center gap-3 rounded-md p-5">
          <Button size="sm">Primary sm</Button>
          <Button>Primary md</Button>
          <Button size="lg">Primary lg</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
        </div>

        <h3 className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
          Badges, tags, avatars, misc
        </h3>
        <div className="surface-card mt-3 flex flex-wrap items-center gap-3 rounded-md p-5">
          <Badge tone="ember">ember</Badge>
          <Badge tone="success">success</Badge>
          <Badge tone="danger">danger</Badge>
          <Badge>neutral</Badge>
          <Tag>menu_item</Tag>
          <Avatar initials="S" />
          <Spinner label="Working" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-20" />
        </div>

        <h3 className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Form field with error</h3>
        <div className="surface-card mt-3 grid gap-4 rounded-md p-5 sm:grid-cols-2">
          <Field label="Bot name" hint="Lowercase letters and dashes.">
            <Input placeholder="pizza-corner" />
          </Field>
          <Field label="API key" error="That key was rejected: check the .env file.">
            <Input placeholder="AQ...." defaultValue="AQ.bad" readOnly />
          </Field>
          <div className="sm:col-span-2">
            <Field label="System prompt" hint="Grounding rules the builder agent will extend.">
              <Textarea defaultValue="Answer only from retrieved context." />
            </Field>
          </div>
        </div>

        <h3 className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
          Tabs &amp; dialog
        </h3>
        <div className="surface-card mt-3 rounded-md p-5">
          <Tabs
            label="Styleguide demo tabs"
            tabs={[
              { id: 'one', label: 'Monthly', content: <p className="text-sm text-ink-2">$19 a month, cancel any time.</p> },
              { id: 'two', label: 'Annual', content: <p className="text-sm text-ink-2">$190 a year: two months free.</p> },
            ]}
          />
          <Button variant="secondary" className="mt-6" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Delete bot?">
            <p className="text-sm text-ink-2">
              This removes the bot, its knowledge base, and every test report. The raw trace files
              stay on disk.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => setDialogOpen(false)}>
                Delete bot
              </Button>
            </div>
          </Dialog>
        </div>

        <h3 className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Code</h3>
        <div className="mt-3">
          <CodeBlock code={'botforge build pizza-corner  # 21 tests, 4 gates, 3 revisions max'} />
        </div>
      </section>

      {/* effects gallery */}
      <section aria-labelledby="sg-fx" className="mt-14">
        <h2 id="sg-fx" className="font-display text-xl font-bold">
          Effects gallery
        </h2>
        <p className="mt-2 text-sm text-ink-3">
          Two effects per element maximum. Every entry has a reduced-motion fallback.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="surface-card p-5">
            <h3 className="text-sm font-semibold">Glassmorphism</h3>
            <p className="mt-1 text-xs text-ink-3">Nav and hero chip only, never behind body copy.</p>
            <div className="glass mt-3 rounded-md p-4 text-sm">Glass panel over aurora</div>
          </div>
          <div className="surface-card p-5">
            <h3 className="text-sm font-semibold">Aurora</h3>
            <p className="mt-1 text-xs text-ink-3">Fixed radial blobs, opacity under .35.</p>
            <div className="relative mt-3 h-16 overflow-hidden rounded-md bg-black">
              <div className="absolute inset-0" style={{ background: 'radial-gradient(120px 60px at 70% 30%, rgba(238,107,47,.35), transparent 70%)' }} />
            </div>
          </div>
          <div className="surface-card p-5">
            <h3 className="text-sm font-semibold">Gradient text</h3>
            <p className="mt-1 text-xs text-ink-3">One word, both stops above 3:1.</p>
            <p className="mt-3 text-lg font-bold" style={{ backgroundImage: 'linear-gradient(90deg, var(--color-ember-soft), var(--color-ember))', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
              hardens
            </p>
          </div>
          <div className="surface-card p-5">
            <h3 className="text-sm font-semibold">Marquee</h3>
            <p className="mt-1 text-xs text-ink-3">Pauses on hover and focus, static under reduced motion.</p>
            <div className="marquee mt-3 overflow-hidden rounded-md border border-line bg-black/40 py-2" tabIndex={0}>
              <div className="marquee-track gap-6 font-mono text-xs text-ink-3">
                {['INGEST', 'DESIGN', 'BUILD', 'TEST', 'DEPLOY', 'INGEST', 'DESIGN', 'BUILD', 'TEST', 'DEPLOY'].map((s, i) => (
                  <span key={i} aria-hidden={i >= 5}>{s}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
