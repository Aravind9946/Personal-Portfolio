import type { HTMLAttributes } from 'react';
import { cx } from './cx';

/** Admin panel card: surface, 1px hairline, large radius (DESIGN.md §1.5). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx('rounded-lg border border-border bg-surface p-6 shadow-md', className)}
      {...rest}
    />
  );
}
