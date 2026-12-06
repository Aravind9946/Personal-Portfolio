import type { FormEvent, ReactNode } from 'react';
import { Button, Card } from '../ui';

/**
 * A card that is one form: title, fields, and Save / Discard at the bottom
 * (shown while something changed). `error` is a message for the whole form.
 */
export function FormCard({
  title,
  description,
  children,
  onSubmit,
  dirty,
  saving,
  onDiscard,
  error,
  saveLabel = 'Save changes',
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onSubmit: (event: FormEvent) => void;
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
  error?: string | null;
  saveLabel?: string;
}) {
  return (
    <Card>
      <form noValidate onSubmit={onSubmit} aria-label={title} className="flex flex-col gap-4">
        <div>
          <h2 className="t-card-title text-text">{title}</h2>
          {description && <p className="mt-1 t-small text-muted">{description}</p>}
        </div>
        {children}
        {error && (
          <p
            role="alert"
            className="rounded-sm border border-danger px-4 py-3 t-body-sm text-danger"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="ghost" onClick={onDiscard} disabled={!dirty || saving}>
            Discard
          </Button>
          <Button type="submit" variant="primary" loading={saving} disabled={!dirty}>
            {saveLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
