import { forwardRef } from 'react';
import { Input } from '../ui';

/** A month picker for a date stored as the first of the month (`2023-04-01`). */
export const MonthInput = forwardRef<
  HTMLInputElement,
  {
    id: string;
    value: string | null | undefined;
    onChange: (value: string | null) => void;
    onBlur?: () => void;
    invalid?: boolean;
    disabled?: boolean;
    'aria-describedby'?: string;
  }
>(function MonthInput({ value, onChange, ...rest }, ref) {
  return (
    <Input
      ref={ref}
      type="month"
      value={value ? value.slice(0, 7) : ''}
      onChange={(event) => onChange(event.target.value ? `${event.target.value}-01` : null)}
      {...rest}
    />
  );
});
