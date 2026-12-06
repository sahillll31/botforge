import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Minus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useSeo } from '@/components/ui/Reveal'
import { PLANS, annualPrice } from '@/data/plans'

const MATRIX: { feature: string; values: (string | boolean)[] }[] = [
  { feature: 'Bots', values: ['1', '10', '50'] },
  { feature: 'Tests per build', values: ['21', '35', '50'] },
  { feature: 'Knowledge bases', values: ['1', '10', 'Unlimited'] },
  { feature: 'Web widget', values: [true, true, true] },
  { feature: 'Widget badge removed', values: [false, true, true] },
  { feature: 'Telegram channel', values: [false, true, true] },
  { feature: 'WhatsApp test number guide', values: [false, false, true] },
  { feature: 'Bring your own LLM keys', values: [false, true, true] },
  { feature: 'Per-client workspaces', values: [false, false, true] },
  { feature: 'Support', values: ['Community', 'Email 72h', 'Email 48h'] },
]

export default function Pricing() {
  useSeo(
    'Pricing',
    'Free, Pro at $19 a month, and Shop at $49. Every plan runs the full self-testing pipeline. Annual billing saves two months.'
  )
  const [annual, setAnnual] = useState(false)

  return (
    <div className="mx-auto max-w-5xl px-6 pt-36">
      <div className="text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Pricing that admits what it is
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          Every plan runs the identical self-testing pipeline. Paid tiers buy volume, channels, and
          the badge removal, not a better bot. Demo data.
        </p>
        <div className="mt-8 inline-flex items-center gap-3">
          <span id="bill-label" className="text-sm font-medium text-ink-2">
            Billing
          </span>
          <div
            role="group"
            aria-labelledby="bill-label"
            className="glass flex rounded-pill p-1"
          >
            {(['Monthly', 'Annual'] as const).map((label) => {
              const isAnnual = label === 'Annual'
              const active = annual === isAnnual
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAnnual(isAnnual)}
                  className={`min-h-9 rounded-pill px-5 text-[13.5px] font-medium transition-colors ${
                    active ? 'bg-ember text-ember-ink' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {label}
                  {isAnnual && <span className="ml-1.5 text-[11px] opacity-75">-17%</span>}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* plans */}
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => {
          const price = annual ? annualPrice(p.monthly) : p.monthly
          return (
            <div
              key={p.id}
              className={`surface-card relative flex flex-col p-6 ${p.recommended ? 'border-ember/60' : ''}`}
            >
              {p.recommended && (
                <Badge tone="ember" className="absolute -top-3 left-6">
                  Recommended
                </Badge>
              )}
              <h2 className="font-display text-lg font-semibold">{p.name}</h2>
              <p className="mt-1 text-[13px] leading-snug text-ink-3">{p.tagline}</p>
              <p className="mt-5 font-mono text-3xl font-semibold">
                {price === 0 ? 'Free' : `$${price}`}
                <span className="text-sm font-normal text-ink-3">
                  {price === 0 ? '' : annual ? ' /yr' : ' /mo'}
                </span>
              </p>
              {annual && price > 0 && (
                <p className="mt-1 text-xs text-success">
                  saves ${p.monthly * 12 - price} a year
                </p>
              )}
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-[13.5px] text-ink-2">
                    <Check size={15} className="mt-0.5 flex-none text-ember" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link to="/signup" className="block">
                  <Button
                    variant={p.recommended ? 'primary' : 'secondary'}
                    className="w-full"
                    aria-label={`Get started with the ${p.name} plan`}
                  >
                    {p.monthly === 0 ? 'Start free' : `Choose ${p.name}`}
                  </Button>
                </Link>
              </div>
            </div>
          )
        })}
      </div>

      {/* comparison matrix */}
      <section aria-labelledby="matrix" className="mt-16">
        <h2 id="matrix" className="font-display text-2xl font-bold tracking-tight">
          Compare the plans
        </h2>
        <div className="surface-card mt-6 overflow-x-auto rounded-md">
          <table className="w-full min-w-[560px] border-collapse text-[14px]">
            <caption className="sr-only">Feature comparison across Free, Pro, and Shop plans</caption>
            <thead>
              <tr className="border-b border-line text-left font-mono text-[11px] uppercase tracking-wider text-ink-3">
                <th scope="col" className="p-4 font-medium">Feature</th>
                {PLANS.map((p) => (
                  <th key={p.id} scope="col" className="p-4 font-medium">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row) => (
                <tr key={row.feature} className="border-b border-line/60 last:border-0">
                  <th scope="row" className="p-4 text-left font-normal text-ink-2">
                    {row.feature}
                  </th>
                  {row.values.map((v, i) => (
                    <td key={i} className="p-4 text-ink">
                      {typeof v === 'boolean' ? (
                        v ? (
                          <Check size={16} className="text-ember" aria-label="Included" />
                        ) : (
                          <Minus size={16} className="text-ink-3" aria-label="Not included" />
                        )
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="p-faq" className="mx-auto mt-16 max-w-3xl">
        <h2 id="p-faq" className="font-display text-2xl font-bold tracking-tight">
          Pricing questions
        </h2>
        {[
          {
            q: 'Is the Free plan usable or a trial?',
            a: 'Usable, permanently. One bot, the full pipeline, 21 tests per build. It is how you evaluate the test reports before paying for volume.',
          },
          {
            q: 'What do paid plans actually improve?',
            a: 'Volume and channels: more bots, more tests per build, badge removal, Telegram, and workspaces. The pipeline itself is identical, because the gates are the product.',
          },
          {
            q: 'Can I bring my own model keys?',
            a: 'On Pro and up. The runtime is provider-agnostic by design: Gemini free tier by default, OpenAI or local Ollama by environment variable. Your keys, your data path.',
          },
          {
            q: 'How does annual billing work?',
            a: 'Annual equals ten months: you pay for ten and get twelve. Switch back to monthly any time; unused annual time is credited.',
          },
        ].map((f) => (
          <details key={f.q} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-medium">
              {f.q}
              <span aria-hidden className="font-mono text-lg text-ember-soft transition-transform duration-200 group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="max-w-[70ch] pb-5 text-[14.5px] leading-relaxed text-ink-2">{f.a}</p>
          </details>
        ))}
      </section>

      {/* contact sales */}
      <section aria-labelledby="sales" className="mt-16 pb-10">
        <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h2 id="sales" className="font-display text-lg font-semibold">
              Need 50+ bots or on-prem models?
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              We scope custom builds for agencies and franchises. Reply within 2 business days.
            </p>
          </div>
          <Link to="/contact">
            <Button variant="secondary">Contact sales</Button>
          </Link>
        </div>
      </section>
    </div>
  )
}
