import { cx } from './cx';

/** A grey placeholder block while content loads (DESIGN.md §5: not designed; surface tone, soft pulse). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx('animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none', className)}
    />
  );
}
