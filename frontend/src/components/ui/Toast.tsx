import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, AlertTriangle } from 'lucide-react'

type Toast = { id: number; text: string; tone: 'success' | 'error' }
type ToastContextValue = { push: (text: string, tone?: Toast['tone']) => void }

const ToastContext = createContext<ToastContextValue>({ push: () => {} })

export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 left-1/2 z-[80] flex -translate-x-1/2 flex-col items-center gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="glass-strong flex items-center gap-2.5 rounded-pill px-5 py-2.5 text-sm text-ink shadow-md"
          >
            {t.tone === 'success' ? (
              <CheckCircle2 size={16} className="text-success" aria-hidden />
            ) : (
              <AlertTriangle size={16} className="text-danger" aria-hidden />
            )}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
