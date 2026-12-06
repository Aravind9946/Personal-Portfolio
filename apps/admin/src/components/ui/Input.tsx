import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

/** Text / email / password input (DESIGN.md §5 "Input"). */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid = false, className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cx(
        'h-12 w-full rounded-sm border bg-sunken px-4 t-body-sm text-text',
        'transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none',
        'focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/40',
        'disabled:opacity-40',
        invalid ? 'border-danger' : 'border-border',
        className,
      )}
      {...rest}
    />
  );
});
