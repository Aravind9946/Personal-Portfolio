import { useEffect } from 'react';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { useBlocker } from 'react-router';
import { ApiError, fallbackErrorMessage } from './api';

/**
 * Puts the API's field errors (`fields: { "body.jobTitle": [...] }`) onto the form fields.
 * Returns a message for the form as a whole when no field matched.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): string | null {
  if (!(error instanceof ApiError)) return fallbackErrorMessage;
  let matched = false;
  for (const [key, messages] of Object.entries(error.fields ?? {})) {
    const name = key.replace(/^body\./, '');
    if (!name || name === '_') continue;
    setError(name as Path<T>, { type: 'server', message: messages[0] });
    matched = true;
  }
  return matched ? null : error.message;
}

/**
 * Warns before leaving with unsaved changes (another page, or the other side via ?view=): in-app navigation shows our dialog (the returned
 * blocker); closing or reloading the tab shows the browser's own prompt.
 */
export function useUnsavedChangesGuard(dirty: boolean) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
  return blocker;
}
