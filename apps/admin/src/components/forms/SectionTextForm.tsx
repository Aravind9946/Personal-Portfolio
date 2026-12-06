import { type SectionName, sectionTextInputSchema, type View } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller } from 'react-hook-form';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { SectionText } from '../../lib/types';
import { Field, Input, Textarea } from '../ui';
import { FormCard } from './FormCard';
import { StringListEditor } from './StringListEditor';
import { useSaveForm } from './use-save-form';

export interface ExtraDetailField {
  key: string;
  label: string;
}

/** The texts of one section on one side: small heading, heading, paragraphs and extra details. */
export function SectionTextForm({
  view,
  sectionName,
  title,
  extraFields = [],
  onDirtyChange,
}: {
  view: View;
  sectionName: SectionName;
  title: string;
  extraFields?: ExtraDetailField[];
  onDirtyChange: (dirty: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const query = queries.sectionTexts(view);
  const { data } = useQuery(query);
  const current = data?.find((item) => item.sectionName === sectionName);
  const values =
    data === undefined
      ? undefined
      : {
          smallHeading: current?.smallHeading ?? '',
          mainHeading: current?.mainHeading ?? '',
          paragraphs: current?.paragraphs ?? [],
          extraDetails: Object.fromEntries(
            extraFields.map(({ key }) => [key, current?.extraDetails[key] ?? '']),
          ),
        };
  const { form, cardProps } = useSaveForm({
    schema: sectionTextInputSchema,
    values,
    onDirtyChange,
    save: async (body) => {
      // Keep extra details this form doesn't show.
      const extraDetails = { ...current?.extraDetails, ...body.extraDetails };
      const saved = await apiFetch<SectionText>(
        `/api/admin/section-texts/${view}/${sectionName}`,
        json('PUT', { ...body, extraDetails }),
      );
      queryClient.setQueryData<SectionText[]>(query.queryKey, (items = []) => [
        ...items.filter((item) => item.sectionName !== sectionName),
        saved,
      ]);
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const id = `${view}-${sectionName}`;
  const extraErrors = errors.extraDetails as Record<string, { message?: string }> | undefined;

  return (
    <FormCard title={title} {...cardProps}>
      <Field id={`${id}-small-heading`} label="Small heading" error={errors.smallHeading?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} {...aria} {...register('smallHeading')} />
        )}
      </Field>
      <Field id={`${id}-heading`} label="Heading" error={errors.mainHeading?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={2} {...aria} {...register('mainHeading')} />
        )}
      </Field>
      <Controller
        control={control}
        name="paragraphs"
        render={({ field }) => (
          <StringListEditor
            label="Paragraphs"
            itemLabel="Paragraph"
            addLabel="Add paragraph"
            multiline
            max={10}
            values={field.value ?? []}
            onChange={field.onChange}
            errors={(errors.paragraphs as { message?: string }[] | undefined)?.map?.(
              (e) => e?.message,
            )}
          />
        )}
      />
      {extraFields.map(({ key, label }) => (
        <Field key={key} id={`${id}-${key}`} label={label} error={extraErrors?.[key]?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register(`extraDetails.${key}`)} />
          )}
        </Field>
      ))}
    </FormCard>
  );
}
