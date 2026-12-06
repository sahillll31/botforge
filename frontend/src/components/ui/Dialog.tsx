import {
  useEffect,
  useRef,
  type ReactNode,
  type DialogHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type DialogProps = DialogHTMLAttributes<HTMLDialogElement> & {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/** Native <dialog> wrapper: closes on Escape, backdrop click, and the close
 *  button. Traps and returns focus (the native element does both). */
export function Dialog({ open, onClose, title, children, className, ...props }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const lastTrigger = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open) {
      lastTrigger.current = document.activeElement as HTMLElement
      if (!el.open) el.showModal()
    } else if (el.open) {
      el.close()
    }
  }, [open])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const handleClose = () => {
      onClose()
      lastTrigger.current?.focus()
    }
    const handleCancel = (e: Event) => {
      e.preventDefault()
      handleClose()
    }
    const handleClick = (e: MouseEvent) => {
      if (e.target === el) handleClose()
    }
    el.addEventListener('close', handleClose)
    el.addEventListener('cancel', handleCancel)
    el.addEventListener('click', handleClick)
    return () => {
      el.removeEventListener('close', handleClose)
      el.removeEventListener('cancel', handleCancel)
      el.removeEventListener('click', handleClick)
    }
  }, [onClose])

  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className={cn(
        'm-auto w-[min(92vw,460px)] rounded-md bg-surface p-0 text-ink shadow-md backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-in',
        className
      )}
      {...props}
    >
      <div className="border-b border-line p-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="dialog-title" className="font-display text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-sm text-ink-3 transition-colors hover:bg-white/5 hover:text-ink"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </dialog>,
    document.body
  )
}
