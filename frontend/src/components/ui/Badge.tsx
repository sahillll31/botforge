import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tone = 'ember' | 'success' | 'danger' | 'neutral'

const TONES: Record<Tone, string> = {
  ember: 'border-ember/40 bg-ember/10 text-ember-soft',
  success: 'border-success/40 bg-success/10 text-success',
  danger: 'border-danger/40 bg-danger/10 text-danger',
  neutral: 'border-line-strong bg-surface-2 text-ink-2',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 font-mono text-[11px]',
        TONES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border border-line bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-ink-3',
        className
      )}
    >
      {children}
    </span>
  )
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-t border-line', className)} />
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex h-10 w-10 flex-none items-center justify-center rounded-md bg-gradient-to-br from-ember to-ember-deep font-display text-[15px] font-bold text-ember-ink',
        className
      )}
    >
      {initials}
    </span>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-ink-3">
      <span
        aria-hidden
        className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-ember"
      />
      {label}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'block animate-pulse rounded-sm bg-surface-2',
        className
      )}
    />
  )
}
