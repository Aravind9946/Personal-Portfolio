import type { ReactNode } from 'react';

/** Label + control + error message. `children` gets the matching ids via the render prop. */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: (props: { id: string; 'aria-describedby'?: string; invalid: boolean }) => ReactNode;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="t-label text-text">
        {label}
      </label>
      {children({ id, 'aria-describedby': error ? errorId : undefined, invalid: Boolean(error) })}
      {error && (
        <p id={errorId} className="t-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
