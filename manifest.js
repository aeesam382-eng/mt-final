export default function manifest() {
  return {
    name: 'MT', short_name: 'MT', start_url: '/', scope: '/', display: 'standalone',
    background_color: '#0e0b05', theme_color: '#d4af37',
    icons: [
      { src: '/icon-192', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
