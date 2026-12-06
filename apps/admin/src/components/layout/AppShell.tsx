import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { authClient } from '../../lib/auth-client';
import { sessionQuery } from '../../lib/queries/session';
import { Button, Logo } from '../ui';
import { Sidebar } from './Sidebar';

/**
 * Every signed-in screen: 240px sidebar + content (DESIGN.md §1.5, §4.2).
 * Below 1024px the sidebar becomes a drawer behind a menu button.
 */
export function AppShell() {
  const { data: admin } = useSuspenseQuery(sessionQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const signOut = useMutation({
    mutationFn: () => authClient.signOut(),
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(sessionQuery.queryKey, null);
      void navigate('/sign-in', { replace: true });
    },
  });

  // Close the drawer on navigation and with Escape.
  useEffect(() => setDrawerOpen(false), [location.pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  // The guard's loader only renders this after a session was found.
  if (!admin) return null;

  const sidebar = (
    <Sidebar
      admin={admin}
      onNavigate={() => setDrawerOpen(false)}
      onSignOut={() => signOut.mutate()}
      signingOut={signOut.isPending}
    />
  );

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[var(--admin-sidebar-width)_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-border bg-sunken light:bg-surface lg:block">
        {sidebar}
      </aside>

      {/* Small screens: top bar + drawer */}
      <div className="flex items-center justify-between border-b border-border bg-sunken px-4 py-3 light:bg-surface lg:hidden">
        <Logo studio />
        <Button
          ref={menuButton}
          size="icon"
          variant="ghost"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          aria-controls="studio-drawer"
          onClick={() => setDrawerOpen(true)}
        >
          <Menu aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </Button>
      </div>
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-bg/70"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            id="studio-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 w-[var(--admin-sidebar-width)] border-r border-border bg-sunken light:bg-surface"
          >
            <Button
              size="icon"
              variant="ghost"
              aria-label="Close menu"
              className="absolute top-3 right-3"
              onClick={() => setDrawerOpen(false)}
              autoFocus
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </Button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1160px] p-5 sm:p-7">
        <Outlet />
      </main>
    </div>
  );
}
