import { useState } from 'react';
import { fallbackErrorMessage } from '../../lib/api';
import { authClient, toApiError } from '../../lib/auth-client';
import { Button, Card, ConfirmDialog, useToast } from '../ui';

/** Sign out every browser except this one (a lost laptop, a shared computer). */
export function SessionsCard() {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const signOutOthers = async () => {
    setBusy(true);
    try {
      const { error } = await authClient.revokeOtherSessions();
      if (error) throw toApiError(error);
      toast.success('Signed out of every other browser.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : fallbackErrorMessage);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="t-card-title text-text">Signed-in browsers</h2>
          <p className="mt-1 t-small text-muted">You stay signed in here.</p>
        </div>
        <Button onClick={() => setConfirming(true)}>Sign out everywhere else</Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Sign out everywhere else?"
        message="Every other browser signed in to the Studio will need your password again."
        confirmLabel="Sign out"
        busy={busy}
        onConfirm={() => void signOutOthers()}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}
