import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cx } from './cx';

/** Multi-line input, resizable vertically (DESIGN.md §5 "Input: textarea"). */
export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ invalid = false, className, rows = 3, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cx(
        'w-full resize-y rounded-sm border bg-sunken px-4 py-3 t-body-sm text-text',
        'focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-focus/40 focus-visible:outline-none',
        invalid ? 'border-danger' : 'border-border',
        className,
      )}
      {...rest}
    />
  );
});
