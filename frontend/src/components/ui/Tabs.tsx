import { useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tab = { id: string; label: string; content: ReactNode }

/** APG tabs: roving tabindex, Arrow/Home/End keys, aria-controls/labelledby. */
export function Tabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: React.KeyboardEvent) {
    let next: number | null = null
    if (e.key === 'ArrowRight') next = (active + 1) % tabs.length
    if (e.key === 'ArrowLeft') next = (active - 1 + tabs.length) % tabs.length
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = tabs.length - 1
    if (next !== null) {
      e.preventDefault()
      setActive(next)
      refs.current[next]?.focus()
    }
  }

  return (
    <div>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex flex-wrap gap-1">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active === i}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            className={cn(
              'rounded-pill px-4 py-2 text-[13.5px] font-medium transition-colors',
              active === i
                ? 'bg-ember text-ember-ink'
                : 'text-ink-2 hover:bg-white/5 hover:text-ink'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`panel-${tab.id}`}
          aria-labelledby={`tab-${tab.id}`}
          hidden={active !== i}
          className="pt-6"
        >
          {active === i && tab.content}
        </div>
      ))}
    </div>
  )
}
