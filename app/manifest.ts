import type { MetadataRoute } from 'next';

// Installable app: opens straight onto your card, full screen, no browser bars.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'punchcard',
    short_name: 'punchcard',
    description: 'A time clock for habits. Punch in, punch out, and watch each month fill.',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f1f4f6',
    theme_color: '#f1f4f6',
    categories: ['productivity', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Your card', url: '/app', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Groups', url: '/groups', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
