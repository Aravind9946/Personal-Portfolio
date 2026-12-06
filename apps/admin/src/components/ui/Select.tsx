import { ChevronDown } from 'lucide-react';
import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cx } from './cx';

/** Native select styled like the inputs. */
export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & {
    invalid?: boolean;
    options: readonly { value: string; label: string }[];
  }
>(function Select({ invalid = false, className, options, ...rest }, ref) {
  return (
    <div className={cx('relative', className)}>
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cx(
          'h-10 w-full appearance-none rounded-sm border bg-sunken pr-10 pl-4 t-body-sm text-text',
          'focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-focus/40 focus-visible:outline-none',
          invalid ? 'border-danger' : 'border-border',
        )}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle"
      />
    </div>
  );
});
