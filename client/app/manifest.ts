import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Dakika', short_name: 'Dakika', description: 'Lessons that cannot go unpaid. Tutors are paid minute by minute while they teach.',
    start_url: '/', display: 'standalone', background_color: '#0B0912', theme_color: '#0B0912',
    icons: [{ src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }, { src: '/apple-icon', type: 'image/png', sizes: '180x180' }],
  }
}
