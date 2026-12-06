import type { Blocker } from 'react-router';
import { ConfirmDialog } from '../ui';

/** Shown when leaving a page with unsaved changes (DESIGN.md §4.4 "unsaved-changes guard"). */
export function UnsavedChangesDialog({ blocker }: { blocker: Blocker }) {
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      title="Leave without saving?"
      message="Your changes on this page haven't been saved."
      confirmLabel="Leave page"
      destructive
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}
