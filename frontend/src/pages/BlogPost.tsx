import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Link2 } from 'lucide-react'
import { useSeo } from '@/components/ui/Reveal'
import { useToast } from '@/components/ui/Toast'
import { POSTS } from '@/data/posts'
import NotFound from '@/pages/NotFound'

function slugify(heading: string) {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export default function BlogPost() {
  const { slug } = useParams()
  const post = POSTS.find((p) => p.slug === slug)
  useSeo(post ? post.title : 'Post not found', post?.excerpt ?? 'Post not found')
  const { push } = useToast()
  const [copied, setCopied] = useState(false)

  if (!post || !post.body) return <NotFound />

  const headings = post.body.filter((p) => p.startsWith('## '))
  const related = POSTS.filter((p) => p.slug !== post.slug && p.category === post.category).slice(0, 2)
  const shareUrl = `https://botforge.dev/blog/${post.slug}`

  return (
    <article className="mx-auto max-w-3xl px-6 pt-36">
      <Link to="/blog" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> All posts
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs text-ink-3">
          {new Date(post.date + 'T00:00:00').toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}{' '}
          · {post.readTime} min read
        </span>
        <span className="rounded-pill border border-line bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-ink-3">
          {post.category}
        </span>
      </div>
      <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {post.title}
      </h1>
      <div className="mt-5 flex items-center justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br from-ember to-ember-deep font-display font-bold text-ember-ink"
          >
            {post.author.initials}
          </span>
          <div>
            <p className="text-sm font-medium">{post.author.name}</p>
            <p className="text-xs text-ink-3">{post.author.role}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(shareUrl)
              setCopied(true)
              push('Link copied to clipboard')
              setTimeout(() => setCopied(false), 1500)
            }}
            className="flex min-h-11 items-center gap-1.5 rounded-pill border border-line-strong px-3.5 text-xs font-medium text-ink-2 hover:text-ink"
          >
            {copied ? <Check size={14} className="text-success" aria-hidden /> : <Link2 size={14} aria-hidden />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener"
            className="flex min-h-11 items-center rounded-pill border border-line-strong px-3.5 text-xs font-medium text-ink-2 hover:text-ink"
          >
            Share on X
          </a>
        </div>
      </div>

      <div className="mt-8 grid gap-10 sm:grid-cols-[200px_1fr]">
        {/* TOC */}
        <nav aria-label="Table of contents" className="hidden sm:block">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
            On this page
          </p>
          <ul className="space-y-2 border-l border-line text-[13px]">
            {headings.map((h) => (
              <li key={h}>
                <a
                  href={`#${slugify(h.replace('## ', ''))}`}
                  className="block border-l-2 border-transparent py-0.5 pl-3 text-ink-3 hover:border-ember hover:text-ink"
                >
                  {h.replace('## ', '')}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* body */}
        <div className="prose-body max-w-[68ch]">
          {post.body.map((para, i) =>
            para.startsWith('## ') ? (
              <h2
                key={i}
                id={slugify(para.replace('## ', ''))}
                className="mb-3 mt-10 scroll-mt-24 font-display text-xl font-bold tracking-tight first:mt-0"
              >
                {para.replace('## ', '')}
              </h2>
            ) : (
              <p key={i} className="mb-5 text-[15.5px] leading-[1.75] text-ink-2">
                {para}
              </p>
            )
          )}
        </div>
      </div>

      {/* related */}
      <section aria-labelledby="related" className="mt-16 border-t border-line pt-10">
        <h2 id="related" className="font-display text-xl font-bold tracking-tight">
          Related
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {related.map((p) => (
            <Link key={p.slug} to={`/blog/${p.slug}`} className="surface-card glass-hover rounded-md p-5">
              <span className="font-mono text-[11px] text-ink-3">
                {p.category} · {p.readTime} min
              </span>
              <h3 className="mt-2 font-display text-[15.5px] font-semibold leading-snug">{p.title}</h3>
            </Link>
          ))}
        </div>
      </section>
    </article>
  )
}
