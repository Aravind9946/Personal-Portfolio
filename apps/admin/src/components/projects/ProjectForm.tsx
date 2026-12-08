import { devProjectInputSchema } from '@portfolio/shared';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import type { DevProject } from '../../lib/types';
import { toUrlName } from '../../lib/url-name';
import { MediaPicker } from '../forms/MediaPicker';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { StatusSelect } from '../forms/StatusSelect';
import { StringListEditor } from '../forms/StringListEditor';
import { useRowForm } from '../forms/use-row-form';
import { Checkbox, Field, Input, Textarea } from '../ui';

/** One developer project. */
export function ProjectForm(props: RowFormProps<DevProject>) {
  const { row } = props;
  const { form, rowProps } = useRowForm(props, devProjectInputSchema, {
    projectTitle: row?.projectTitle ?? '',
    urlName: row?.urlName ?? '',
    shortSummary: row?.shortSummary ?? '',
    fullDetails: row?.fullDetails ?? '',
    technologiesUsed: row?.technologiesUsed ?? [],
    sourceCodeUrl: row?.sourceCodeUrl ?? '',
    liveDemoUrl: row?.liveDemoUrl ?? '',
    coverImageId: row?.coverImageId ?? null,
    isFeatured: row?.isFeatured ?? false,
    publishStatus: row?.publishStatus ?? 'draft',
  });
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  // A new project's address follows its title until the address is edited by hand.
  const [followTitle, setFollowTitle] = useState(row === null);
  const id = `project-${row?.id ?? 'new'}`;
  const title = register('projectTitle');
  const urlName = register('urlName');

  return (
    <RowForm label={row ? `Project ${row.projectTitle}` : 'New project'} {...rowProps}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-title`} label="Title" error={errors.projectTitle?.message}>
          {({ invalid, ...aria }) => (
            <Input
              invalid={invalid}
              className="h-10"
              {...aria}
              {...title}
              onChange={(event) => {
                void title.onChange(event);
                if (followTitle) setValue('urlName', toUrlName(event.target.value));
              }}
            />
          )}
        </Field>
        <Field id={`${id}-url-name`} label="Page address" error={errors.urlName?.message}>
          {({ invalid, ...aria }) => (
            <Input
              invalid={invalid}
              className="h-10"
              placeholder="my-project"
              {...aria}
              {...urlName}
              onChange={(event) => {
                setFollowTitle(false);
                void urlName.onChange(event);
              }}
            />
          )}
        </Field>
      </div>
      <Field id={`${id}-summary`} label="Summary" error={errors.shortSummary?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={2} {...aria} {...register('shortSummary')} />
        )}
      </Field>
      <Field id={`${id}-details`} label="Full details" error={errors.fullDetails?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={6} {...aria} {...register('fullDetails')} />
        )}
      </Field>
      <Controller
        control={control}
        name="technologiesUsed"
        render={({ field }) => (
          <StringListEditor
            label="Technologies"
            itemLabel="Technology"
            addLabel="Add technology"
            max={20}
            values={field.value ?? []}
            onChange={field.onChange}
            errors={(errors.technologiesUsed as { message?: string }[] | undefined)?.map?.(
              (e) => e?.message,
            )}
          />
        )}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-source`} label="Source code link" error={errors.sourceCodeUrl?.message}>
          {({ invalid, ...aria }) => (
            <Input
              type="url"
              invalid={invalid}
              className="h-10"
              placeholder="https://"
              {...aria}
              {...register('sourceCodeUrl')}
            />
          )}
        </Field>
        <Field id={`${id}-demo`} label="Live demo link" error={errors.liveDemoUrl?.message}>
          {({ invalid, ...aria }) => (
            <Input
              type="url"
              invalid={invalid}
              className="h-10"
              placeholder="https://"
              {...aria}
              {...register('liveDemoUrl')}
            />
          )}
        </Field>
      </div>
      <Controller
        control={control}
        name="coverImageId"
        render={({ field }) => (
          <MediaPicker label="Cover image" value={field.value ?? null} onChange={field.onChange} />
        )}
      />
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <StatusSelect id={`${id}-status`} registration={register('publishStatus')} />
        <Checkbox id={`${id}-featured`} label="Featured" {...register('isFeatured')} />
      </div>
    </RowForm>
  );
}
