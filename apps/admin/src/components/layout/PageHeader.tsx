import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { siteUrl } from '../../lib/config';
import { buttonClasses } from '../ui';
import { PublishButton } from './PublishButton';
import { ThemeToggle } from './ThemeToggle';

/**
 * Top of every admin page: title + subtitle on the left; theme toggle, "View site ↗" and
 * "Publish changes" on the right (DESIGN.md §4.2). `actions` go before Publish.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="t-page-title text-text">{title}</h1>
        {subtitle && <p className="mt-1 t-body-sm text-muted">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <a
          href={siteUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses({ variant: 'secondary' })}
        >
          View site
          <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </a>
        {actions}
        <PublishButton />
      </div>
    </header>
  );
}
