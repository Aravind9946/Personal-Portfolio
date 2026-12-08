import { beforeAfterShowcaseInputSchema } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller } from 'react-hook-form';
import { apiFetch } from '../../lib/api';
import { json } from '../../lib/queries/content';
import type { BeforeAfterShowcase } from '../../lib/types';
import { FormCard } from '../forms/FormCard';
import { MediaPicker } from '../forms/MediaPicker';
import { useSaveForm } from '../forms/use-save-form';
import { Field, Input, Textarea } from '../ui';

const showcaseQuery = {
  queryKey: ['before-after-showcase'],
  queryFn: () => apiFetch<BeforeAfterShowcase | null>('/api/admin/before-after-showcase'),
};

const empty: BeforeAfterShowcase = {
  smallHeading: '',
  mainHeading: '',
  description: '',
  beforeImageId: null,
  afterImageId: null,
  beforeCaption: '',
  afterCaption: '',
};

/** The "Drag to compare" card (DESIGN.md §3.5). */
export function ShowcaseForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const queryClient = useQueryClient();
  const { data } = useQuery(showcaseQuery);
  const { form, cardProps } = useSaveForm({
    schema: beforeAfterShowcaseInputSchema,
    values:
      data === undefined ? undefined : beforeAfterShowcaseInputSchema.parse({ ...empty, ...data }),
    onDirtyChange,
    save: async (body) => {
      const saved = await apiFetch<BeforeAfterShowcase>(
        '/api/admin/before-after-showcase',
        json('PUT', body),
      );
      queryClient.setQueryData(showcaseQuery.queryKey, saved);
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;

  return (
    <FormCard
      title="Before / after"
      description="The “Drag to compare” card under the gallery."
      {...cardProps}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="showcase-small-heading"
          label="Small heading"
          error={errors.smallHeading?.message}
        >
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('smallHeading')} />
          )}
        </Field>
        <Field id="showcase-heading" label="Heading" error={errors.mainHeading?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('mainHeading')} />
          )}
        </Field>
      </div>
      <Field id="showcase-description" label="Text" error={errors.description?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={3} {...aria} {...register('description')} />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {(['before', 'after'] as const).map((side) => (
          <div key={side} className="flex flex-col gap-3">
            <Controller
              control={control}
              name={`${side}ImageId`}
              render={({ field }) => (
                <MediaPicker
                  label={side === 'before' ? 'Before image' : 'After image'}
                  value={field.value ?? null}
                  onChange={field.onChange}
                />
              )}
            />
            <Field
              id={`showcase-${side}-caption`}
              label={side === 'before' ? 'Before caption' : 'After caption'}
              error={errors[`${side}Caption`]?.message}
            >
              {({ invalid, ...aria }) => (
                <Input invalid={invalid} {...aria} {...register(`${side}Caption`)} />
              )}
            </Field>
          </div>
        ))}
      </div>
    </FormCard>
  );
}
