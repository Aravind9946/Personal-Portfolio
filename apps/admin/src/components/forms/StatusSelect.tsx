import { publishStatusValues } from '@portfolio/shared';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { Field, Select } from '../ui';

const statusOptions = publishStatusValues.map((value) => ({
  value,
  label: value === 'live' ? 'Live' : 'Draft',
}));

/** Live / Draft. Drafts stay off the site. */
export function StatusSelect({
  id,
  registration,
}: {
  id: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <Field id={id} label="Status">
      {({ invalid, ...aria }) => (
        <Select invalid={invalid} options={statusOptions} {...aria} {...registration} />
      )}
    </Field>
  );
}

/** "● Live" / "○ Draft", as in the Overview experience table. */
export function StatusText({ status }: { status: string }) {
  return status === 'live' ? (
    <span className="text-success">● Live</span>
  ) : (
    <span className="text-subtle">○ Draft</span>
  );
}
