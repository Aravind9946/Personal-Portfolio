import type { ReactNode } from 'react';

/** Accent count circle, e.g. unread messages in the sidebar (DESIGN.md §4.2). */
export function CountBadge({ children, label }: { children: ReactNode; label: string }) {
  return (
    <span
      aria-label={label}
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 t-small leading-none font-semibold text-white"
    >
      {children}
    </span>
  );
}
