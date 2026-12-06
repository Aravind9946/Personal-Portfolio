import { useQuery } from '@tanstack/react-query';
import { NavLink } from 'react-router';
import { overviewQuery } from '../../lib/queries/overview';
import type { SessionAdmin } from '../../lib/queries/session';
import { CountBadge, cx, Logo } from '../ui';
import { navItems } from './nav-items';

/** Admin sidebar: logo, CONTENT group, user card with sign-out (DESIGN.md §4.2). */
export function Sidebar({
  admin,
  onNavigate,
  onSignOut,
  signingOut,
}: {
  admin: SessionAdmin;
  onNavigate?: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const { data: overview } = useQuery(overviewQuery);
  const newMessages = overview?.newMessages ?? 0;

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-2">
        <Logo studio />
      </div>

      <nav aria-label="Studio" className="flex flex-1 flex-col gap-1">
        <p className="mb-2 px-2 t-eyebrow text-subtle">Content</p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx(
                'flex h-10 items-center justify-between rounded-sm px-3 t-nav transition-colors duration-200',
                isActive
                  ? 'bg-surface-3 text-text'
                  : 'text-muted hover:bg-surface-2 hover:text-text',
              )
            }
          >
            {item.label}
            {item.path === '/messages' && newMessages > 0 && (
              <CountBadge label={`${newMessages} new messages`}>{newMessages}</CountBadge>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-3">
        <span
          aria-hidden="true"
          className="size-9 shrink-0 rounded-full bg-linear-to-br from-accent-text to-accent"
        />
        <div className="min-w-0">
          <p className="truncate t-body-sm font-semibold text-text">{admin.name}</p>
          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="t-small text-muted hover:text-text disabled:opacity-40"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
