import type { Metadata } from 'next';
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
  title: 'punchcard',
  description: 'A time clock for habits. Punch in when you start, punch out when you stop, and watch the year fill.',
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
