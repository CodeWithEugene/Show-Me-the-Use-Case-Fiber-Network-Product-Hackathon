import { ImageResponse } from 'next/og'

// The picture shown when a Dakika link is shared on WhatsApp, X, LinkedIn or Slack.
export const alt = 'Dakika. Lessons that cannot go unpaid.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#0B0912', color: '#FBF7F0', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 32 32">
            <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8E6CF7" /><stop offset=".55" stopColor="#6C8CF5" /><stop offset="1" stopColor="#C17CF2" /></linearGradient></defs>
            <circle cx="16" cy="16" r="10" fill="none" stroke="url(#g)" strokeWidth="3" />
            <path d="M16 16 L16 6 A10 10 0 0 1 24.66 11 Z" fill="url(#g)" />
            <circle cx="16" cy="16" r="2.2" fill="#fff" />
          </svg>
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
