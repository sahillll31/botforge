import {
  createContext,
  forwardRef,
  useContext,
  useId,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'

const FieldContext = createContext<{
  id: string
  describedBy: string | undefined
  invalid: boolean
} | null>(null)

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <FieldContext.Provider value={{ id, describedBy, invalid: !!error }}>
      <div className="w-full">
        <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-medium text-ink">
          {label}
        </label>
        {children}
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-xs text-ink-3">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="mt-1.5 text-xs text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  )
}

function useFieldProps() {
  const ctx = useContext(FieldContext)
  return {
    id: ctx?.id,
    'aria-describedby': ctx?.describedBy,
    'aria-invalid': ctx?.invalid || undefined,
    invalid: ctx?.invalid ?? false,
  }
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    const field = useFieldProps()
    return (
      <input
        ref={ref}
        {...field}
        className={cn(
          'w-full rounded-md border bg-black/40 px-3.5 py-2.5 text-[14.5px] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-ember/60 disabled:opacity-45',
          field.invalid && 'border-danger/70',
          className
        )}
        {...props}
      />
    )
  }
)

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    const field = useFieldProps()
    return (
      <textarea
        ref={ref}
        {...field}
        className={cn(
          'w-full min-h-28 resize-y rounded-md border bg-black/40 px-3.5 py-2.5 text-[14.5px] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-ember/60 disabled:opacity-45',
          field.invalid && 'border-danger/70',
          className
        )}
        {...props}
      />
    )
  }
)
