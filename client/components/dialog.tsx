'use client'
import { useEffect, useId, useRef, type ReactNode } from 'react'

/** Native modal dialog. Esc and the cancel buttons call onClose. */
export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-xl border border-line bg-surface p-6 text-fg shadow-[var(--shadow-3)]">
      <h2 id={id} className="text-xl font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </dialog>
  )
}
