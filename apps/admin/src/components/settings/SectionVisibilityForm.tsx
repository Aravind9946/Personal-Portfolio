import { websiteSettingsInputSchema } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { WebsiteSettings } from '../../lib/types';
import { FormCard } from '../forms/FormCard';
import { useSaveForm } from '../forms/use-save-form';
import { Checkbox } from '../ui';

/** The sections each side can hide (stored as `developer.about`… in `visible_sections`). */
const sections = {
  developer: [
    ['about', 'About'],
    ['experience', 'Experience'],
    ['projects', 'Projects'],
    ['skills', 'Skills'],
    ['contact', 'Contact'],
  ],
  creator: [
    ['about', 'About'],
    ['experience', 'Creative journey'],
    ['selected_work', 'Selected work'],
    ['before_after', 'Before / after'],
    ['skills', 'Creative toolkit'],
    ['contact', 'Contact'],
  ],
} as const;
type Side = keyof typeof sections;
const sides: Side[] = ['developer', 'creator'];

// Keys hold a dot, which form libraries read as nesting: the form uses { developer: { about } }.
const schema = z.object({
  developer: z.record(z.string(), z.boolean()),
  creator: z.record(z.string(), z.boolean()),
});

const toForm = (visible: Record<string, boolean>) =>
  Object.fromEntries(
    sides.map((side) => [
      side,
      Object.fromEntries(sections[side].map(([key]) => [key, visible[`${side}.${key}`] !== false])),
    ]),
  ) as z.input<typeof schema>;

/** Show or hide whole sections of each side of the site. */
export function SectionVisibilityForm({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery(queries.websiteSettings);
  const { form, cardProps } = useSaveForm({
    schema,
    values: data ? toForm(data.visibleSections) : undefined,
    onDirtyChange,
    save: async (change) => {
      const current = await queryClient.ensureQueryData(queries.websiteSettings);
      const visibleSections = { ...current?.visibleSections };
      for (const side of sides) {
        for (const [key, shown] of Object.entries(change[side])) {
          visibleSections[`${side}.${key}`] = shown;
        }
      }
      const body = websiteSettingsInputSchema.parse({ ...current, visibleSections });
      const saved = await apiFetch<WebsiteSettings>(
        '/api/admin/website-settings',
        json('PUT', body),
      );
      queryClient.setQueryData(queries.websiteSettings.queryKey, saved);
    },
  });

  return (
    <FormCard
      title="Sections"
      description="Hidden sections disappear from the site at the next publish. Their content is kept."
      {...cardProps}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {sides.map((side) => (
          <fieldset key={side} className="flex flex-col gap-3">
            <legend className="mb-2 t-label text-text">
              {side === 'developer' ? 'Developer side' : 'Creator side'}
            </legend>
            {sections[side].map(([key, label]) => (
              <Checkbox
                key={key}
                id={`show-${side}-${key}`}
                label={label}
                {...form.register(`${side}.${key}`)}
              />
            ))}
          </fieldset>
        ))}
      </div>
    </FormCard>
  );
}
