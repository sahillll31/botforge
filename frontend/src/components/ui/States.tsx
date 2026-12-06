import type { ReactNode } from 'react'

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <div className="surface-card flex flex-col items-center rounded-md p-12 text-center">
      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-hidden className="text-ink-3">
        <path
          d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
      <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-ink-3">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Something failed',
  body,
  onRetry,
}: {
  title?: string
  body: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-md border border-danger/30 bg-danger/5 p-12 text-center"
    >
      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-hidden className="text-danger">
        <path
          d="M12 8v5m0 3.5v.5M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-ink-2">{body}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-pill bg-ember px-5 py-2.5 text-sm font-semibold text-ember-ink"
        >
          Try again
        </button>
      )}
    </div>
  )
}
