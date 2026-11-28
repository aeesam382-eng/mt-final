import './globals.css';
export const metadata = {
  title: 'MT',
  description: 'MT - Platform + TikTok + YouTube + Facebook + Kick',
  icons: { icon: '/icon-192', apple: '/icon-192' },
};
export const viewport = { themeColor: '#d4af37', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
