'use client'
import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export function CopyLink({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-medium">{label}</span>
      <a href={url} className="break-all text-brand underline">{url}</a>
      <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border-strong" aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}>
        {copied ? <Check aria-hidden className="size-4 text-paid" /> : <Copy aria-hidden className="size-4" />}
      </button>
      <span role="status" className="sr-only">{copied ? 'Copied' : ''}</span>
    </div>
  )
}
