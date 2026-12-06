import { creatorPassionInputSchema } from '@portfolio/shared';
import type { CreatorPassion } from '../../lib/types';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { useRowForm } from '../forms/use-row-form';
import { Checkbox, Field, Input, Textarea } from '../ui';

/** A chip in "Tap a passion" and the text shown when it's picked. */
export function PassionForm(props: RowFormProps<CreatorPassion>) {
  const { row } = props;
  const { form, rowProps } = useRowForm(props, creatorPassionInputSchema, {
    passionName: row?.passionName ?? '',
    description: row?.description ?? '',
    isShownFirst: row?.isShownFirst ?? false,
  });
  const {
    register,
    formState: { errors },
  } = form;
  const id = `passion-${row?.id ?? 'new'}`;

  return (
    <RowForm label={row ? `Passion ${row.passionName}` : 'New passion'} {...rowProps}>
      <Field id={`${id}-name`} label="Name" error={errors.passionName?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} className="h-10" {...aria} {...register('passionName')} />
        )}
      </Field>
      <Field id={`${id}-description`} label="Description" error={errors.description?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={2} {...aria} {...register('description')} />
        )}
      </Field>
      <Checkbox id={`${id}-first`} label="Selected first" {...register('isShownFirst')} />
    </RowForm>
  );
}
