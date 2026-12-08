import { websiteSettingsInputSchema } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller } from 'react-hook-form';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { WebsiteSettings } from '../../lib/types';
import { FormCard } from '../forms/FormCard';
import { MediaPicker } from '../forms/MediaPicker';
import { useSaveForm } from '../forms/use-save-form';
import { Field, Input, Select, Textarea } from '../ui';

const schema = websiteSettingsInputSchema.pick({
  websiteTitle: true,
  seoDescription: true,
  shareImageId: true,
  footerText: true,
  defaultTheme: true,
  defaultView: true,
});

const themeOptions = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: "Follow the visitor's device" },
];
const viewOptions = [
  { value: 'developer', label: 'Developer' },
  { value: 'creator', label: 'Creator' },
];

/** Site title, search & sharing, footer, and what a first visit looks like. */
export function SiteSettingsForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const queryClient = useQueryClient();
  const { data } = useQuery(queries.websiteSettings);
  const { form, cardProps } = useSaveForm({
    schema,
    values: data ? schema.parse(data) : undefined,
    onDirtyChange,
    save: async (change) => {
      const current = await queryClient.ensureQueryData(queries.websiteSettings);
      const body = websiteSettingsInputSchema.parse({ ...current, ...change });
      const saved = await apiFetch<WebsiteSettings>(
        '/api/admin/website-settings',
        json('PUT', body),
      );
      queryClient.setQueryData(queries.websiteSettings.queryKey, saved);
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;

  return (
    <FormCard title="Site" {...cardProps}>
      <Field id="website-title" label="Site title" error={errors.websiteTitle?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} {...aria} {...register('websiteTitle')} />
        )}
      </Field>
      <Field
        id="seo-description"
        label="Search result description"
        error={errors.seoDescription?.message}
      >
        {({ invalid, ...aria }) => (
          <Textarea invalid={invalid} rows={2} {...aria} {...register('seoDescription')} />
        )}
      </Field>
      <Controller
        control={control}
        name="shareImageId"
        render={({ field }) => (
          <MediaPicker label="Share image" value={field.value ?? null} onChange={field.onChange} />
        )}
      />
      <Field id="footer-text" label="Footer text" error={errors.footerText?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} {...aria} {...register('footerText')} />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="default-theme" label="Theme on first visit">
          {({ invalid, ...aria }) => (
            <Select
              invalid={invalid}
              options={themeOptions}
              {...aria}
              {...register('defaultTheme')}
            />
          )}
        </Field>
        <Field id="default-view" label="Side on first visit">
          {({ invalid, ...aria }) => (
            <Select
              invalid={invalid}
              options={viewOptions}
              {...aria}
              {...register('defaultView')}
            />
          )}
        </Field>
      </div>
    </FormCard>
  );
}
