import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

export function CodeBlock({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className={cn('code-block group relative overflow-x-auto', className)}>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(code)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
        aria-label={copied ? 'Copied to clipboard' : 'Copy code'}
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-sm border border-white/10 bg-white/5 text-ink-3 transition-colors hover:text-ink"
      >
        {copied ? <Check size={14} className="text-success" aria-hidden /> : <Copy size={14} aria-hidden />}
      </button>
      <pre className="p-4 pr-12 font-mono text-[12.5px] leading-relaxed text-ink-2">
        <code>{code}</code>
      </pre>
    </div>
  )
}
