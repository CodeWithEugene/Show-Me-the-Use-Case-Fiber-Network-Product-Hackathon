'use client'
// A code sample with a file name, light syntax colouring and a copy button.
import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'

const TOKEN = /(\/\/[^\n]*|#[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`)|\b(const|await|async|new|return|import|from|export|function|true|false|null)\b|\b(\d[\d_]*n?)\b/g

function colour(code: string, lang: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0, k = 0
  for (const m of code.matchAll(TOKEN)) {
    const [text, comment, str, kw, num] = m
    // '#' starts a comment only in shell samples.
    if (comment?.startsWith('#') && lang !== 'bash') continue
    out.push(code.slice(last, m.index))
    const cls = comment ? 'text-fg-muted italic' : str ? 'text-[#f0a6e6]' : kw ? 'text-brand font-medium' : num ? 'text-[#8fb8ff]' : ''
    out.push(<span key={k++} className={cls}>{text}</span>)
    last = m.index! + text.length
  }
  out.push(code.slice(last))
  return out
}

export function CodeBlock({ file, lang, code }: { file: string; lang: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ }
  }
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-surface-sunken">
      <figcaption className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 text-sm">
        <span className="font-mono text-fg-muted">{file}</span>
        <button type="button" onClick={copy} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-fg-muted hover:bg-surface hover:text-fg">
          {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}{copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed"><code className="font-mono">{colour(code, lang)}</code></pre>
    </figure>
  )
}
