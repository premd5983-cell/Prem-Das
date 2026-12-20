import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { FirebaseErrorBoundary } from '@/components/FirebaseErrorBoundary';

export const viewport: Viewport = {
  themeColor: '#6ba8e5',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Iron Regime — Photorealistic 3D Multiplayer Tactical Action',
  description:
    'Enter 5 distinct photorealistic 3D arenas with sculpted operatives, cybernetic implants, armored vehicles, Phantom ZX-9 superbike, solo ops, squad co-op, and 1v1 duels.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Iron Regime',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Iron Regime — Photorealistic 3D Multiplayer Tactical Action',
    description:
      'Enter 5 distinct photorealistic 3D arenas with sculpted operatives, cybernetic implants, armored vehicles, Phantom ZX-9 superbike, solo ops, squad co-op, and 1v1 duels.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Iron Regime — Photorealistic 3D Multiplayer Tactical Action',
    description:
      'Enter 5 distinct photorealistic 3D arenas with sculpted operatives, cybernetic implants, armored vehicles, Phantom ZX-9 superbike, solo ops, squad co-op, and 1v1 duels.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#c4ddf4] text-[#0f172a] font-sans antialiased overflow-hidden select-none"
      >
        <FirebaseErrorBoundary>{children}</FirebaseErrorBoundary>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
