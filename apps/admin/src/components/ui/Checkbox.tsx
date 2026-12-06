import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';

/** Square checkbox with the accent fill (DESIGN.md §5 "Checkbox"). */
export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode }
>(function Checkbox({ label, className, id, ...rest }, ref) {
  return (
    <label htmlFor={id} className={cx('inline-flex cursor-pointer items-center gap-3', className)}>
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="size-5 shrink-0 cursor-pointer rounded-xs border border-border bg-surface accent-accent"
        {...rest}
      />
      <span className="t-body-sm text-muted">{label}</span>
    </label>
  );
});
