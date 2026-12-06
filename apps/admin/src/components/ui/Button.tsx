import { type ButtonHTMLAttributes, forwardRef } from 'react';
import { cx } from './cx';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

/** Shared look for buttons and button-styled links (DESIGN.md §5 "Button"). */
export function buttonClasses({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
}: { variant?: ButtonVariant; size?: 'md' | 'lg' | 'icon'; fullWidth?: boolean } = {}) {
  return cx(
    'inline-flex items-center justify-center gap-2 rounded-sm t-button whitespace-nowrap select-none',
    'transition-[transform,box-shadow,background-color,opacity] duration-200 ease-out',
    'active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100',
    'disabled:pointer-events-none disabled:opacity-40',
    size === 'icon' && 'size-10',
    size === 'md' && 'h-10 px-4',
    size === 'lg' && 'h-12 px-5',
    fullWidth && 'w-full',
    variant === 'primary' && 'bg-btn-primary text-btn-fg shadow-btn hover:brightness-105',
    variant === 'secondary' &&
      'border border-border bg-surface-2 text-text light:bg-surface hover:border-border-strong',
    variant === 'ghost' && 'text-muted hover:bg-surface-2 hover:text-text',
    variant === 'destructive' && 'border border-danger text-danger hover:bg-surface-2',
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'lg' | 'icon';
  fullWidth?: boolean;
  /** Shows a spinner and blocks clicks; the label stays (DESIGN.md §5). */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, fullWidth, loading = false, className, children, disabled, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClasses({ variant, size, fullWidth }), className)}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
});
