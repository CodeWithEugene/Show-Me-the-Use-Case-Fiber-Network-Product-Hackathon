import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Dakika', short_name: 'Dakika', description: 'Lessons that cannot go unpaid. Tutors are paid minute by minute while they teach.',
    start_url: '/', display: 'standalone', background_color: '#0B0912', theme_color: '#0B0912',
    icons: [{ src: '/icon.png', type: 'image/png', sizes: '64x64' }, { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' }, { src: '/brand/logo-mark.png', type: 'image/png', sizes: '512x512' }],
  }
}
