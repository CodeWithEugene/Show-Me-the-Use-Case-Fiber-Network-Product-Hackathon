'use client'
// GitHub link and theme button for the site header.
import { useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'

export const REPO_URL = 'https://github.com/CodeWithEugene/Show-Me-the-Use-Case-Fiber-Network-Product-Hackathon'
const KEY = 'color-scheme'
const iconCls = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-fg-muted hover:bg-surface hover:text-fg'

export function GitHubLink() {
  return (
    <a href={REPO_URL} target="_blank" rel="noopener" className={iconCls}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5 fill-current"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
      <span className="nav-label sr-only">Source code on GitHub</span>
    </a>
  )
}

/** The override lives in its own meta tag, so Next's metadata tag is never touched. */
const overrideMeta = () => {
  let m = document.querySelector<HTMLMetaElement>('meta#theme-override')
  if (!m) { m = document.createElement('meta'); m.id = 'theme-override'; m.name = 'color-scheme'; document.head.prepend(m) }
  return m
}
const apply = (v: string | null) => { overrideMeta().content = v ?? 'light dark' }

/**
 * Two state toggle (modern-web-guidance dark-mode-toggle): it always switches to the opposite of what is on
 * screen. Switching back to match the system clears the stored choice, so the site follows the system again.
 */
export function ThemeToggle() {
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === KEY) apply(e.newValue) }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [])
  const toggle = () => {
    let stored: string | null = null
    try { stored = localStorage.getItem(KEY) } catch { /* storage blocked */ }
    const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    const target = (stored ?? system) === 'dark' ? 'light' : 'dark'
    const next = target === system ? null : target
    try { if (next) localStorage.setItem(KEY, next); else localStorage.removeItem(KEY) } catch { /* still applied for this page */ }
    apply(next)
  }
  return (
    <button type="button" onClick={toggle} className={iconCls}>
      <span className="theme-to-dark items-center gap-2"><Moon aria-hidden className="size-5" /><span className="nav-label sr-only">Switch to dark theme</span></span>
      <span className="theme-to-light items-center gap-2"><Sun aria-hidden className="size-5" /><span className="nav-label sr-only">Switch to light theme</span></span>
    </button>
  )
}

/** Runs before first paint (inline in the document head) so a stored theme never flashes the wrong one. */
export const THEME_BOOT = `try{var s=localStorage.getItem('${KEY}');if(s==='light'||s==='dark'){var m=document.createElement('meta');m.id='theme-override';m.name='color-scheme';m.content=s;document.head.prepend(m)}}catch(e){}`
