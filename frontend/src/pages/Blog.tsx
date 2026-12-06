import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSeo } from '@/components/ui/Reveal'
import { POSTS, CATEGORIES } from '@/data/posts'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'

function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function Blog() {
  useSeo(
    'Blog',
    'Engineering notes from the BotForge factory: the self-testing loop, chunking strategy, tool-calling across providers, and honest cost math.'
  )
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All')
  const featured = POSTS[0]
  const rest = POSTS.slice(1).filter((p) => category === 'All' || p.category === category)

  return (
    <div className="mx-auto max-w-5xl px-6 pt-36">
      <h1 className="font-display text-4xl font-bold tracking-tight">Factory notes</h1>
      <p className="mt-3 max-w-xl text-ink-2">
        How the pipeline works, what the tests catch, and what it all costs. Written from real runs.
      </p>

      {/* featured */}
      <Link
        to={`/blog/${featured.slug}`}
        className="surface-card glass-hover mt-10 block rounded-md p-7"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="ember">Featured</Badge>
          <span className="font-mono text-xs text-ink-3">
            {formatDate(featured.date)} · {featured.readTime} min read
          </span>
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-[28px]">
          {featured.title}
        </h2>
        <p className="mt-3 max-w-[65ch] text-[14.5px] leading-relaxed text-ink-2">
          {featured.excerpt}
        </p>
        <span className="mt-4 inline-block text-sm font-medium text-ember-soft">Read the article &rarr;</span>
      </Link>

      {/* filter */}
      <div className="mt-12 flex flex-wrap items-center gap-2">
        <span className="mr-2 font-mono text-xs uppercase tracking-wider text-ink-3">Filter</span>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={`min-h-9 rounded-pill px-4 text-[13.5px] font-medium transition-colors ${
              category === c ? 'bg-ember text-ember-ink' : 'border border-line-strong text-ink-2 hover:text-ink'
            }`}
          >
            {c}
          </button>
        ))}
        <span className="ml-auto font-mono text-xs text-ink-3" aria-live="polite">
          {rest.length} post{rest.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* cards */}
      {rest.length === 0 ? (
        <EmptyState
          title="Nothing in this category yet"
          body="We write when there is something measured to say. Try All, or check the featured post."
          action={
            <button
              type="button"
              onClick={() => setCategory('All')}
              className="rounded-pill bg-ember px-5 py-2.5 text-sm font-semibold text-ember-ink"
            >
              Show all posts
            </button>
          }
        />
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <Link
              key={p.slug}
              to={`/blog/${p.slug}`}
              className="surface-card glass-hover flex flex-col rounded-md p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge>{p.category}</Badge>
                <span className="font-mono text-[11px] text-ink-3">{p.readTime} min</span>
              </div>
              <h2 className="mt-4 font-display text-[17px] font-semibold leading-snug">{p.title}</h2>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-3">{p.excerpt}</p>
              <span className="mt-4 font-mono text-[11px] text-ink-3">{formatDate(p.date)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
