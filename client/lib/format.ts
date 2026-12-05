export const fmtTime = (iso: string | null | undefined, tz?: string) =>
  iso ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: tz }).format(new Date(iso)) : ''
export const fmtClock = (iso: string, tz?: string) => new Intl.DateTimeFormat('en', { timeStyle: 'short', timeZone: tz }).format(new Date(iso))
export const fmtDay = (iso: string, tz?: string) => new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz }).format(new Date(iso))
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
