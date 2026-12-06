import { myProfileInputSchema } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller } from 'react-hook-form';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { MyProfile } from '../../lib/types';
import { FormCard } from '../forms/FormCard';
import { ImagePicker } from '../forms/ImagePicker';
import { useSaveForm } from '../forms/use-save-form';
import { Field, Input } from '../ui';

/** Photo, name and greeting (my_profile). */
export function ProfileForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const queryClient = useQueryClient();
  const { data } = useQuery(queries.myProfile);
  const { form, cardProps } = useSaveForm({
    schema: myProfileInputSchema,
    values:
      data ??
      (data === null ? { fullName: '', greetingText: '', profilePhotoId: null } : undefined),
    onDirtyChange,
    save: async (body) => {
      const saved = await apiFetch<MyProfile>('/api/admin/my-profile', json('PUT', body));
      queryClient.setQueryData(queries.myProfile.queryKey, saved);
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;

  return (
    <FormCard title="Profile" {...cardProps}>
      <Controller
        control={control}
        name="profilePhotoId"
        render={({ field }) => (
          <ImagePicker label="Photo" round value={field.value ?? null} onChange={field.onChange} />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="full-name" label="Name" error={errors.fullName?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} {...aria} {...register('fullName')} />
          )}
        </Field>
        <Field id="greeting" label="Greeting" error={errors.greetingText?.message}>
          {({ invalid, ...aria }) => (
            <Input
              invalid={invalid}
              placeholder="Hi, I'm Aravind."
              {...aria}
              {...register('greetingText')}
            />
          )}
        </Field>
      </div>
    </FormCard>
  );
}
