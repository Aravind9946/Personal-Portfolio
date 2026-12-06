import { websiteSettingsInputSchema } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { WebsiteSettings } from '../../lib/types';
import { FormCard } from '../forms/FormCard';
import { useSaveForm } from '../forms/use-save-form';
import { Checkbox, Field, Input } from '../ui';

const schema = websiteSettingsInputSchema.pick({
  contactEmail: true,
  showOpenToWorkBadge: true,
  openToWorkBadgeText: true,
});

/** Contact email and the open-to-work badge (part of website_settings). */
export function ContactBadgeForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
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
    formState: { errors },
  } = form;

  return (
    <FormCard title="Contact & badge" {...cardProps}>
      <Field id="contact-email" label="Contact email" error={errors.contactEmail?.message}>
        {({ invalid, ...aria }) => (
          <Input type="email" invalid={invalid} {...aria} {...register('contactEmail')} />
        )}
      </Field>
      <Field id="badge-text" label="Badge text" error={errors.openToWorkBadgeText?.message}>
        {({ invalid, ...aria }) => (
          <Input invalid={invalid} {...aria} {...register('openToWorkBadgeText')} />
        )}
      </Field>
      <Checkbox
        id="show-badge"
        label="Show the badge on the site"
        {...register('showOpenToWorkBadge')}
      />
    </FormCard>
  );
}
