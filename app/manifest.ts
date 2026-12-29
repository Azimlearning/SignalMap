import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SignalMap',
    short_name: 'SignalMap',
    description: 'Skill demand, salaries and career paths from real Malaysian job postings.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#3730a3',
    icons: [
      { src: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' },
      { src: '/icons/icon-512.png', type: 'image/png', sizes: '512x512' },
      { src: '/icons/icon-mask.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
    ],
  }
}
