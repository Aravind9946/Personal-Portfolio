import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';

/**
 * Square checkbox with the accent fill (DESIGN.md §5 "Checkbox").
 * `labelFirst`: label on the left, box on the right across the full width (Overview badge row).
 */
export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; labelFirst?: boolean }
>(function Checkbox({ label, labelFirst = false, className, id, ...rest }, ref) {
  return (
    <label
      htmlFor={id}
      className={cx(
        'cursor-pointer items-center gap-3',
        labelFirst ? 'flex w-full flex-row-reverse justify-between' : 'inline-flex',
        className,
      )}
    >
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="size-5 shrink-0 cursor-pointer rounded-xs border border-border bg-surface accent-accent disabled:cursor-default"
        {...rest}
      />
      <span className={cx('t-body-sm', labelFirst ? 'text-text' : 'text-muted')}>{label}</span>
    </label>
  );
});
