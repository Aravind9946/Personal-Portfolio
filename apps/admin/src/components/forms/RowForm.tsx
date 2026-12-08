import type { FormEvent, ReactNode } from 'react';
import { Button } from '../ui';

/** One item of a list, edited in place: fields, then Delete / Discard / Save (or Cancel / Add). */
export function RowForm({
  label,
  isNew,
  children,
  onSubmit,
  dirty,
  saving,
  onDiscard,
  error,
  onCancel,
  onDelete,
}: {
  label: string;
  isNew: boolean;
  children: ReactNode;
  onSubmit: (event: FormEvent) => void;
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
  error?: string | null;
  onCancel: () => void;
  onDelete: () => void;
  /** Accepted from useSaveForm's props; rows always have their values. */
  loading?: boolean;
}) {
  return (
    <form noValidate onSubmit={onSubmit} aria-label={label} className="flex flex-col gap-3">
      {children}
      {error && (
        <p role="alert" className="rounded-sm border border-danger px-4 py-3 t-body-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {isNew ? (
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        ) : (
          <>
            <Button
              variant="ghost"
              className="mr-auto text-danger"
              onClick={onDelete}
              disabled={saving}
            >
              Delete
            </Button>
            <Button variant="ghost" onClick={onDiscard} disabled={!dirty || saving}>
              Discard
            </Button>
          </>
        )}
        <Button
          type="submit"
          variant={isNew || dirty ? 'primary' : 'secondary'}
          loading={saving}
          disabled={!isNew && !dirty}
        >
          {isNew ? 'Add' : 'Save'}
        </Button>
      </div>
    </form>
  );
}
