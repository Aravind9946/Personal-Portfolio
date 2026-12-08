import { chipColourValues, skillInputSchema } from '@portfolio/shared';
import { useQuery } from '@tanstack/react-query';
import { Controller } from 'react-hook-form';
import { queries } from '../../lib/queries/content';
import type { Skill, SkillGroup } from '../../lib/types';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { useRowForm } from '../forms/use-row-form';
import { Checkbox, Field, Input, Select, Textarea } from '../ui';

export const chipColourLabels = { normal: 'Plain', tinted: 'Tinted', warm: 'Warm' } as const;
const colourOptions = chipColourValues.map((value) => ({ value, label: chipColourLabels[value] }));
const rowOptions = [
  { value: '', label: 'Not in the moving rows' },
  { value: '1', label: 'Row 1 (moves left)' },
  { value: '2', label: 'Row 2 (moves right)' },
];

/** One skill: chip in a moving row and / or a card under a group tab. */
export function SkillForm(props: RowFormProps<Skill>) {
  const { row, view = 'developer' } = props;
  const { data: groups = [] } = useQuery(queries.list<SkillGroup>('skill-groups', view));
  const { form, rowProps } = useRowForm(props, skillInputSchema, {
    view: row?.view ?? view,
    skillName: row?.skillName ?? '',
    description: row?.description ?? '',
    skillGroupId: row?.skillGroupId ?? null,
    scrollingRow: row ? (row.scrollingRow ?? null) : 1,
    showAsCard: row?.showAsCard ?? false,
    chipColour: row?.chipColour ?? 'normal',
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const id = `skill-${row?.id ?? 'new'}`;
  const groupOptions = [
    { value: '', label: 'No group' },
    ...groups.map((group) => ({ value: group.id, label: group.groupName })),
  ];

  return (
    <RowForm label={row ? `Skill ${row.skillName}` : 'New skill'} {...rowProps}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-name`} label="Name" error={errors.skillName?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} className="h-10" {...aria} {...register('skillName')} />
          )}
        </Field>
        <Field id={`${id}-group`} label="Group">
          {({ invalid, ...aria }) => (
            <Controller
              control={control}
              name="skillGroupId"
              render={({ field }) => (
                <Select
                  invalid={invalid}
                  {...aria}
                  options={groupOptions}
                  value={field.value ?? ''}
                  onChange={(event) => field.onChange(event.target.value || null)}
                />
              )}
            />
          )}
        </Field>
        <Field id={`${id}-row`} label="Moving row">
          {({ invalid, ...aria }) => (
            <Controller
              control={control}
              name="scrollingRow"
              render={({ field }) => (
                <Select
                  invalid={invalid}
                  {...aria}
                  options={rowOptions}
                  value={field.value ? String(field.value) : ''}
                  onChange={(event) =>
                    field.onChange(event.target.value ? Number(event.target.value) : null)
                  }
                />
              )}
            />
          )}
        </Field>
        <Field id={`${id}-colour`} label="Chip colour">
          {({ invalid, ...aria }) => (
            <Select
              invalid={invalid}
              options={colourOptions}
              {...aria}
              {...register('chipColour')}
            />
          )}
        </Field>
      </div>
      <Field id={`${id}-description`} label="Card text" error={errors.description?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={2} {...aria} {...register('description')} />
        )}
      </Field>
      <Checkbox
        id={`${id}-card`}
        label="Show as a card under its group"
        {...register('showAsCard')}
      />
    </RowForm>
  );
}
