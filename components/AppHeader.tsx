'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { usePathname } from 'next/navigation';
import { useAuth } from '@workos-inc/authkit-nextjs/components';
import { CalendarDays, Settings, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/Wordmark';
import { cn } from '@/lib/utils';
import { useLiveTitle } from '@/lib/use-live-title';

const NAV = [
  { href: '/app', label: 'Card', icon: CalendarDays },
  { href: '/groups', label: 'Groups', icon: Users },
  { href: '/settings', label: 'Settings', icon: Settings },
];

// §11 Nav: 56px, paper 92% + blur when sticky, hairline bottom, active item
// underlined in accent.
export function AppHeader() {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const { isAuthenticated } = useConvexAuth();
  const ensureUser = useMutation(api.users.ensureUser);
  // On every signed-in page, the tab title and app badge show a running timer.
  const current = useQuery(api.timer.current, isAuthenticated ? {} : 'skip');
  useLiveTitle(current);

  // Every signed-in page: create or refresh the user row, which also syncs
  // group memberships from WorkOS (an invite accepted by email shows up here).
  useEffect(() => {
    if (!isAuthenticated) return;
    ensureUser({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }).catch(() =>
      toast('Could not load your account. Check your connection, then reload the page.'),
    );
  }, [isAuthenticated, ensureUser]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-hair bg-paper/92 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-8">
            <Wordmark href="/app" />
            <nav aria-label="Main" className="hidden h-14 items-stretch gap-6 sm:flex">
              {NAV.map((item) => {
                const active = isActive(item.href);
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

      {/* Phones: the same two places as a bottom tab bar, within thumb reach and
        clear of the home bar. Pages leave room for it with .app-page. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-hair bg-paper/92 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <ul className="grid h-16 grid-cols-3">
          {NAV.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-full flex-col items-center justify-center gap-1 border-t-2 text-small font-bold transition-colors duration-(--dur-1) ease-(--ease)',
                    active ? 'border-accent text-ink' : 'border-transparent text-ink-2',
                  )}
                >
                  <Icon className="size-[23px] stroke-[1.5]" aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
