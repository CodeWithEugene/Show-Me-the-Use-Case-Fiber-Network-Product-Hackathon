import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

// The picture shown when a Dakika link is shared on WhatsApp, X, LinkedIn or Slack.
export const alt = 'Dakika. Lessons that cannot go unpaid.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// The 3D logo mark, read at build time (this image is generated once, not per request).
const mark = `data:image/png;base64,${readFileSync(join(process.cwd(), 'public/brand/logo-mark.png')).toString('base64')}`

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#0B0912', color: '#FBF7F0', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} width={96} height={96} alt="" />
          <div style={{ fontSize: 48, fontWeight: 700 }}>Dakika</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, backgroundImage: 'linear-gradient(100deg, #8E6CF7, #6C8CF5 55%, #C17CF2)', backgroundClip: 'text', color: 'transparent' }}>Lessons that</div>
          <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>cannot go unpaid.</div>
          <div style={{ marginTop: 28, fontSize: 32, color: '#ADA6BD' }}>Tutors are paid minute by minute, while they teach. On the Fiber Network.</div>
        </div>
      </div>
    ),
    size,
  )
}
