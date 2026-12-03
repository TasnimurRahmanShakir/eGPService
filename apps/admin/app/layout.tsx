import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: 'eGP Tender BD Admin Portal',
  description: 'Enterprise Administrative Portal for eGP Client & Tender Operations',
  appleWebApp: {
    capable: true,
    title: 'eGP Admin',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/e-GP Tender BD Identity-20.png',
    shortcut: '/e-GP Tender BD Identity-20.png',
    apple: '/e-GP Tender BD Identity-19.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#059669',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <Toaster richColors position="top-right" theme="light" />
      </body>
    </html>
  );
}
