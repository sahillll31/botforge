import { Link } from 'react-router-dom'
import { useSeo } from '@/components/ui/Reveal'

export default function NotFound() {
  useSeo('Page not found', 'This page does not exist. Head back home or read the blog.')
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-ember-soft">ERROR 404</p>
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">
        No bot forged at this address
      </h1>
      <p className="mt-4 text-ink-2">
        The route you asked for is not in the knowledge base. Unlike our chatbots, this page will
        not guess.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="rounded-pill bg-ember px-5 py-2.5 text-sm font-semibold text-ember-ink">
          Go home
        </Link>
        <Link to="/blog" className="rounded-pill border border-line-strong px-5 py-2.5 text-sm font-semibold">
          Read the blog
        </Link>
        <Link to="/pricing" className="rounded-pill border border-line-strong px-5 py-2.5 text-sm font-semibold">
          See pricing
        </Link>
      </div>
    </div>
  )
}
