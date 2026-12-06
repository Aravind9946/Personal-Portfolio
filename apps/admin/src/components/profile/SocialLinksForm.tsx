import { socialMediaLinksInputSchema, socialPlatformValues } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { apiFetch } from '../../lib/api';
import { json } from '../../lib/queries/content';
import { FormCard } from '../forms/FormCard';
import { useSaveForm } from '../forms/use-save-form';
import { Button, Field, Input, Select } from '../ui';

interface SocialLink {
  platformName: (typeof socialPlatformValues)[number];
  buttonText: string;
  mobileButtonText: string;
  linkUrl: string;
}

const socialLinksQuery = {
  queryKey: ['social-media-links'],
  queryFn: async () =>
    (await apiFetch<{ items: SocialLink[] }>('/api/admin/social-media-links')).items,
};

const platformOptions = socialPlatformValues.map((value) => ({
  value,
  label: {
    github: 'GitHub',
    linkedin: 'LinkedIn',
    youtube: 'YouTube',
    instagram: 'Instagram',
    other: 'Other',
  }[value],
}));

/** Social links shown in the nav and footer; saved as one list in this order. */
export function SocialLinksForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const queryClient = useQueryClient();
  const { data } = useQuery(socialLinksQuery);
  const { form, cardProps } = useSaveForm({
    schema: socialMediaLinksInputSchema,
    values: data
      ? {
          links: data.map(({ platformName, buttonText, mobileButtonText, linkUrl }) => ({
            platformName,
            buttonText,
            mobileButtonText,
            linkUrl,
          })),
        }
      : undefined,
    onDirtyChange,
    save: async (body) => {
      const saved = await apiFetch<{ items: SocialLink[] }>(
        '/api/admin/social-media-links',
        json('PUT', body),
      );
      queryClient.setQueryData(socialLinksQuery.queryKey, saved.items);
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const links = useFieldArray({ control, name: 'links' });

  return (
    <FormCard title="Social links" {...cardProps}>
      <ol className="flex flex-col gap-3">
        {links.fields.map((row, index) => {
          const rowErrors = errors.links?.[index];
          return (
            <li
              key={row.id}
              className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1.2fr_1fr_2fr_auto] sm:items-end"
            >
              <Field id={`link-${index}-platform`} label="Platform">
                {({ invalid, ...aria }) => (
                  <Select
                    invalid={invalid}
                    options={platformOptions}
                    {...aria}
                    {...register(`links.${index}.platformName`)}
                  />
                )}
              </Field>
              <Field
                id={`link-${index}-text`}
                label="Button text"
                error={rowErrors?.buttonText?.message}
              >
                {({ invalid, ...aria }) => (
                  <Input
                    invalid={invalid}
                    className="h-10"
                    {...aria}
                    {...register(`links.${index}.buttonText`)}
                  />
                )}
              </Field>
              <Field
                id={`link-${index}-mobile`}
                label="On phones"
                error={rowErrors?.mobileButtonText?.message}
              >
                {({ invalid, ...aria }) => (
                  <Input
                    invalid={invalid}
                    className="h-10"
                    {...aria}
                    {...register(`links.${index}.mobileButtonText`)}
                  />
                )}
              </Field>
              <Field id={`link-${index}-url`} label="Link" error={rowErrors?.linkUrl?.message}>
                {({ invalid, ...aria }) => (
                  <Input
                    type="url"
                    invalid={invalid}
                    className="h-10"
                    placeholder="https://"
                    {...aria}
                    {...register(`links.${index}.linkUrl`)}
                  />
                )}
              </Field>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move link ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => links.move(index, index - 1)}
                >
                  <ArrowUp aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move link ${index + 1} down`}
                  disabled={index === links.fields.length - 1}
                  onClick={() => links.move(index, index + 1)}
                >
                  <ArrowDown aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove link ${index + 1}`}
                  onClick={() => links.remove(index)}
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      {links.fields.length < 12 && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() =>
            links.append({
              platformName: 'github',
              buttonText: '',
              mobileButtonText: '',
              linkUrl: '',
            })
          }
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
          Add link
        </Button>
      )}
    </FormCard>
  );
}
