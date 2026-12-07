// Email templates. Each returns a subject, a plain text part and an HTML part that say the same thing.
// HTML uses tables and inline styles because many mail clients ignore <style> and modern layout.

const C = { brand: '#5B3FA8', brandDeep: '#3F2A80', tint: '#EEE8FA', paper: '#FBF7F0', ink: '#1C1917', muted: '#57534E', line: '#E7E1D6', white: '#FFFFFF' }
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, Helvetica, Arial, sans-serif"

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

export interface Rendered { subject: string; text: string; html: string }

/** The shared frame: brand bar, one white card, a quiet footer. `preheader` is the inbox preview line. */
function frame(opts: { preheader: string; body: string; appUrl: string }): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>Dakika</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
    <tr><td style="padding:0 4px 16px;font-family:${FONT};font-size:24px;font-weight:700;color:${C.brand};">Dakika</td></tr>
    <tr><td style="background:${C.white};border:1px solid ${C.line};border-radius:12px;padding:32px 28px;font-family:${FONT};color:${C.ink};">
      ${opts.body}
    </td></tr>
    <tr><td style="padding:20px 4px 0;font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted};">
      Dakika pays tutors minute by minute over the Fiber Network. This is a testnet demo and no real money moves.<br>
      <a href="${esc(opts.appUrl)}" style="color:${C.muted};">${esc(opts.appUrl.replace(/^https?:\/\//, ''))}</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`
}

export function signInCode(args: { code: string; minutes: number; appUrl: string }): Rendered {
  const { code, minutes, appUrl } = args
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`
  const text = [
    `Your Dakika sign in code is ${code}.`,
    '',
    `Type it on the sign in page. It works for ${minutes} minutes and only once.`,
    '',
    'If you did not ask for this code, you can ignore this email. Nobody can sign in without it.',
    '',
    `Dakika, ${appUrl}`,
  ].join('\n')
  const body = `
      <h1 style="margin:0 0 12px;font-size:20px;line-height:28px;font-weight:700;">Your sign in code</h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:22px;color:${C.muted};">Type this code on the Dakika sign in page.</p>
      <div style="margin:0 0 24px;padding:18px 0;background:${C.tint};border-radius:10px;text-align:center;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:34px;line-height:40px;font-weight:700;letter-spacing:6px;color:${C.brandDeep};">${esc(spaced)}</div>
      <p style="margin:0 0 8px;font-size:14px;line-height:21px;color:${C.ink};">It works for ${minutes} minutes and only once.</p>
      <p style="margin:0;font-size:14px;line-height:21px;color:${C.muted};">If you did not ask for this code, you can ignore this email. Nobody can sign in without it.</p>`
  return { subject: `${code} is your Dakika code`, text, html: frame({ preheader: `Your code is ${code}. It works for ${minutes} minutes.`, body, appUrl }) }
}
