import type { Metadata, Viewport } from 'next';
import { Schibsted_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { ConvexClientProvider } from '@/components/ConvexClientProvider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { withAuth } from '@workos-inc/authkit-nextjs';

const sans = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-qm-sans',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-qm-mono',
});

export const metadata: Metadata = {
  // Link previews (app/opengraph-image.png) need absolute URLs.
  metadataBase: new URL('https://punchin.zeroql.dev'),
  title: 'punchcard',
  description: 'A time clock for habits. Punch in when you start, punch out when you stop, and watch each month fill.',
  applicationName: 'punchcard',
  // Home-screen app on iPhone: no browser bars, our own title, status bar follows the page.
  appleWebApp: { capable: true, title: 'punchcard', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Draw under the notch and home bar; layouts pad with env(safe-area-inset-*).
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1f4f6' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1c26' },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { accessToken } = await withAuth();
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="bg-paper font-sans text-ink">
        <ConvexClientProvider expectAuth={!!accessToken}>
          <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
          <Toaster />
        </ConvexClientProvider>
      </body>
    </html>
  );
}
