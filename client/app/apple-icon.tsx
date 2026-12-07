import { ImageResponse } from 'next/og'

// Home screen icon for iPhone and iPad. Same mark as app/icon.svg, drawn at 180 px.
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#15121F' }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8E6CF7" /><stop offset=".55" stopColor="#6C8CF5" /><stop offset="1" stopColor="#C17CF2" /></linearGradient></defs>
          <circle cx="16" cy="16" r="10" fill="none" stroke="url(#g)" strokeWidth="3" />
          <path d="M16 16 L16 6 A10 10 0 0 1 24.66 11 Z" fill="url(#g)" />
          <circle cx="16" cy="16" r="2.2" fill="#fff" />
        </svg>
      </div>
    ),
    size,
  )
}
