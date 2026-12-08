import { autoCalculateFromValues, heroSectionInputSchema, type View } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { Controller, useFieldArray } from 'react-hook-form';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { HeroSection } from '../../lib/types';
import { FormCard } from '../forms/FormCard';
import { ImagePicker } from '../forms/MediaPicker';
import { StringListEditor } from '../forms/StringListEditor';
import { useSaveForm } from '../forms/use-save-form';
import { Button, Field, Input, Select, Textarea } from '../ui';

const emptyHero = {
  headlineText: '',
  introParagraph: '',
  mainButtonText: '',
  secondButtonText: '',
  seoPageTitle: '',
  seoPageDescription: '',
  shareImageId: null,
  rotatingWords: [],
  heroNumbers: [],
};

const autoOptions = [
  { value: '', label: 'Typed value' },
  ...autoCalculateFromValues.map((value) => ({
    value,
    label: {
      years_of_experience: 'Years of experience',
      number_of_skills: 'Number of skills',
      number_of_projects: 'Number of projects',
    }[value],
  })),
];

/** The hero for one side: tagline, rotating roles, lead text, buttons, stats, search & sharing. */
export function HeroForm({
  view,
  onDirtyChange,
}: {
  view: View;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const query = queries.heroSection(view);
  const { data } = useQuery(query);
  const values = data === undefined ? undefined : { ...emptyHero, ...(data ?? {}) };
  const { form, cardProps } = useSaveForm({
    schema: heroSectionInputSchema,
    values: values && heroSectionInputSchema.strip().parse(values),
    onDirtyChange,
    save: async (body) => {
      const saved = await apiFetch<HeroSection>(
        `/api/admin/hero-section/${view}`,
        json('PUT', body),
      );
      queryClient.setQueryData(query.queryKey, saved);
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const numbers = useFieldArray({ control, name: 'heroNumbers' });
  const side = view === 'developer' ? 'Developer' : 'Creator';

  return (
    <FormCard
      title={`${side} hero`}
      description="The first screen of this side of the site."
      {...cardProps}
    >
      <Field id={`${view}-headline`} label="Tagline" error={errors.headlineText?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} {...aria} {...register('headlineText')} />
        )}
      </Field>

      <Controller
        control={control}
        name="rotatingWords"
        render={({ field }) => (
          <StringListEditor
            label="Rotating roles"
            itemLabel="Role"
            addLabel="Add role"
            max={12}
            values={field.value ?? []}
            onChange={field.onChange}
            errors={(errors.rotatingWords as { message?: string }[] | undefined)?.map?.(
              (e) => e?.message,
            )}
          />
        )}
      />

      <Field id={`${view}-intro`} label="Lead text" error={errors.introParagraph?.message}>
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={4} {...aria} {...register('introParagraph')} />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${view}-main-button`}
          label="Main button"
          error={errors.mainButtonText?.message}
        >
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('mainButtonText')} />
          )}
        </Field>
        <Field
          id={`${view}-second-button`}
          label="Second button"
          error={errors.secondButtonText?.message}
        >
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('secondButtonText')} />
          )}
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 t-label text-text">Stats</legend>
        {numbers.fields.map((row, index) => {
          const rowErrors = errors.heroNumbers?.[index];
          return (
            <div
              key={row.id}
              className="grid grid-cols-2 items-end gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_0.6fr_2fr_1.6fr_auto]"
            >
              <Field
                id={`${view}-stat-${index}-value`}
                label="Value"
                error={rowErrors?.numberValue?.message}
              >
                {({ invalid, ...aria }) => (
                  <Input
                    invalid={invalid}
                    className="h-10"
                    {...aria}
                    {...register(`heroNumbers.${index}.numberValue`)}
                  />
                )}
              </Field>
              <Field
                id={`${view}-stat-${index}-suffix`}
                label="Suffix"
                error={rowErrors?.numberSuffix?.message}
              >
                {({ invalid, ...aria }) => (
                  <Input
                    invalid={invalid}
                    className="h-10"
                    {...aria}
                    {...register(`heroNumbers.${index}.numberSuffix`)}
                  />
                )}
              </Field>
              <Field
                id={`${view}-stat-${index}-label`}
                label="Label"
                error={rowErrors?.labelText?.message}
              >
                {({ invalid, ...aria }) => (
                  <Input
                    invalid={invalid}
                    className="h-10"
                    {...aria}
                    {...register(`heroNumbers.${index}.labelText`)}
                  />
                )}
              </Field>
              <Field id={`${view}-stat-${index}-auto`} label="Value from">
                {({ invalid, ...aria }) => (
                  <Controller
                    control={control}
                    name={`heroNumbers.${index}.autoCalculateFrom`}
                    render={({ field }) => (
                      <Select
                        invalid={invalid}
                        {...aria}
                        options={autoOptions}
                        value={field.value ?? ''}
                        onChange={(event) => field.onChange(event.target.value || null)}
                      />
                    )}
                  />
                )}
              </Field>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Remove stat ${index + 1}`}
                onClick={() => numbers.remove(index)}
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
              </Button>
            </div>
          );
        })}
        {numbers.fields.length < 6 && (
          <Button
            variant="secondary"
            className="self-start"
            onClick={() =>
              numbers.append({
                numberValue: '',
                numberSuffix: '',
                labelText: '',
                autoCalculateFrom: null,
              })
            }
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
            Add stat
          </Button>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${view}-seo-title`}
          label="Search result title"
          error={errors.seoPageTitle?.message}
        >
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('seoPageTitle')} />
          )}
        </Field>
        <Field
          id={`${view}-seo-description`}
          label="Search result description"
          error={errors.seoPageDescription?.message}
        >
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('seoPageDescription')} />
          )}
        </Field>
      </div>
      <Controller
        control={control}
        name="shareImageId"
        render={({ field }) => (
          <ImagePicker label="Share image" value={field.value ?? null} onChange={field.onChange} />
        )}
      />
    </FormCard>
  );
}
