import { useId } from 'react'

/** The mark: a clock face with the last stretch of time filled in, the minute that was just paid. */
export function LogoMark({ className = 'size-8', tile = false }: { className?: string; tile?: boolean }) {
  const id = useId()
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8E6CF7" /><stop offset="0.55" stopColor="#6C8CF5" /><stop offset="1" stopColor="#C17CF2" />
        </linearGradient>
      </defs>
      {tile && <rect width="32" height="32" rx="9" fill="#15121F" />}
      <circle cx="16" cy="16" r="10" fill="none" stroke={`url(#${id})`} strokeWidth="3" />
      <path d="M16 16 L16 6 A10 10 0 0 1 24.66 11 Z" fill={`url(#${id})`} />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    </svg>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="size-8" />
      <span className="font-display text-2xl font-bold tracking-tight">Dakika</span>
    </span>
  )
}
