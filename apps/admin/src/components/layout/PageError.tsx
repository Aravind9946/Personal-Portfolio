import { RotateCw } from 'lucide-react';
import { useRouteError } from 'react-router';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { Button, Card } from '../ui';

/** Shown in place of a page whose content couldn't be loaded (DESIGN.md §4.4 "States"). */
export function PageError() {
  const error = useRouteError();
  const detail = error instanceof ApiError ? error.message : fallbackErrorMessage;
  return (
    <Card>
      <div role="alert" className="flex flex-col items-start gap-3 py-6">
        <h1 className="t-card-title text-text">This page couldn't load</h1>
        <p className="t-body-sm text-muted">{detail}</p>
        <Button onClick={() => window.location.reload()}>
          <RotateCw aria-hidden="true" className="size-4" strokeWidth={1.5} />
          Try again
        </Button>
      </div>
    </Card>
  );
}
