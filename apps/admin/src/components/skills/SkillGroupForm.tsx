import { skillGroupInputSchema } from '@portfolio/shared';
import type { SkillGroup } from '../../lib/types';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { useRowForm } from '../forms/use-row-form';
import { Field, Input, Textarea } from '../ui';

/** A tab of the skills panel and the line under it. */
export function SkillGroupForm(props: RowFormProps<SkillGroup>) {
  const { row, view = 'developer' } = props;
  const { form, rowProps } = useRowForm(props, skillGroupInputSchema, {
    view: row?.view ?? view,
    groupName: row?.groupName ?? '',
    introText: row?.introText ?? '',
  });
  const {
    register,
    formState: { errors },
  } = form;
  const id = `group-${row?.id ?? 'new'}`;

  return (
    <RowForm label={row ? `Group ${row.groupName}` : 'New group'} {...rowProps}>
      <Field id={`${id}-name`} label="Tab name" error={errors.groupName?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} className="h-10" {...aria} {...register('groupName')} />
        )}
      </Field>
      <Field id={`${id}-intro`} label="Intro text" error={errors.introText?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={2} {...aria} {...register('introText')} />
        )}
      </Field>
    </RowForm>
  );
}
