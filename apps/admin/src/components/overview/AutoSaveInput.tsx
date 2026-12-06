import { useEffect, useId, useState } from 'react';
import type { z } from 'zod';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { Field, Input } from '../ui';

/**
 * A text field that saves itself when you leave it (Overview has no Save button; decision M11).
 * Checks the value with the shared schema first; shows the API's message if saving fails.
 */
export function AutoSaveInput({
  label,
  value,
  schema,
  onSave,
  onSaved,
}: {
  label: string;
  value: string;
  schema: z.ZodType<string>;
  onSave: (value: string) => Promise<unknown>;
  onSaved?: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string>();
  useEffect(() => setDraft(value), [value]);

  const save = async () => {
    const parsed = schema.safeParse(draft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    if (parsed.data === value) return;
    try {
      await onSave(parsed.data);
      onSaved?.();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : fallbackErrorMessage);
    }
  };

  return (
    <Field id={id} label={label} error={error}>
      {({ invalid, ...aria }) => (
        <Input
          value={draft}
          invalid={invalid}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void save()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className="h-10"
          {...aria}
        />
      )}
    </Field>
  );
}
