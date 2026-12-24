'use client';

import { Toaster as Sonner, type ToasterProps } from 'sonner';

// Quiet Manuals toast: ink ground, paper text, bottom-left, 4s, square.
const Toaster = (props: ToasterProps) => (
  <Sonner
    position="bottom-left"
    duration={4000}
    // Phones: sit above the 64px tab bar and the home bar.
    mobileOffset={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
    className="toaster group"
    style={
      {
        '--normal-bg': 'var(--ink)',
        '--normal-text': 'var(--paper)',
        '--normal-border': 'var(--ink)',
        '--border-radius': '0px',
      } as React.CSSProperties
    }
    toastOptions={{ classNames: { toast: 'font-sans text-small shadow-none!' } }}
    {...props}
  />
);

export { Toaster };
