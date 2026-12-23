'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useConvexAuth, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { usePathname } from 'next/navigation';
import { useAuth } from '@workos-inc/authkit-nextjs/components';
import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/Wordmark';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/app', label: 'Card' },
  { href: '/groups', label: 'Groups' },
];

// §11 Nav: 56px, paper 92% + blur when sticky, hairline bottom, active item
// underlined in accent.
export function AppHeader() {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const { isAuthenticated } = useConvexAuth();
  const ensureUser = useMutation(api.users.ensureUser);

  // Every signed-in page: create or refresh the user row, which also syncs
  // group memberships from WorkOS (an invite accepted by email shows up here).
  useEffect(() => {
    if (!isAuthenticated) return;
    void ensureUser({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  }, [isAuthenticated, ensureUser]);

  return (
    <header className="sticky top-0 z-10 border-b border-hair bg-paper/92 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-8">
          <Wordmark href="/app" />
          <nav aria-label="Main" className="flex h-14 items-stretch gap-6">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center border-b-2 text-small font-bold transition-colors duration-(--dur-1) ease-(--ease)',
                    active ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          {user?.email && <span className="hidden text-small text-ink-2 md:inline">{user.email}</span>}
          <Button variant="ghost" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
