import { cx } from './cx';

/** ✦ ARAVIND wordmark, optionally with "Studio" (DESIGN.md §1.6, §4.2). */
export function Logo({ studio = false, className }: { studio?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 text-accent-text light:text-accent"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z" />
      </svg>
      <span className="font-display text-[1.0625rem] font-bold tracking-tight text-text">
        ARAVIND
      </span>
      {studio && <span className="t-small text-muted">Studio</span>}
    </span>
  );
}
