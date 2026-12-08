import { forwardRef } from 'react';
import { Input } from '../ui';

/** A `#RRGGBB` text field with a swatch of the colour typed. Empty means no colour (null). */
export const ColourInput = forwardRef<
  HTMLInputElement,
  {
    id: string;
    value: string | null | undefined;
    onChange: (value: string | null) => void;
    onBlur?: () => void;
    invalid?: boolean;
    'aria-describedby'?: string;
  }
>(function ColourInput({ value, onChange, ...rest }, ref) {
  const valid = Boolean(value && /^#[0-9A-Fa-f]{6}$/.test(value));
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-10 shrink-0 rounded-sm border border-border bg-surface-2"
        style={valid ? { background: value! } : undefined}
      />
      <Input
        ref={ref}
        className="h-10"
        placeholder="#7839E8"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value.trim() || null)}
        {...rest}
      />
    </div>
  );
});
