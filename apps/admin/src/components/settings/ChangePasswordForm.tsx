import { changePasswordSchema } from '@portfolio/shared';
import { ApiError } from '../../lib/api';
import { authClient, toApiError } from '../../lib/auth-client';
import { FormCard } from '../forms/FormCard';
import { useSaveForm } from '../forms/use-save-form';
import { Checkbox, Field, Input } from '../ui';

const empty = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
  signOutOtherBrowsers: true,
};

/** Change the admin password (Better Auth checks the current one). */
export function ChangePasswordForm({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const { form, cardProps } = useSaveForm({
    schema: changePasswordSchema,
    values: empty,
    onDirtyChange,
    successMessage: 'Password changed.',
    // Never keep passwords in the form after saving.
    clearAfterSave: true,
    save: async ({ currentPassword, newPassword, signOutOtherBrowsers }) => {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: signOutOtherBrowsers,
      });
      if (!error) return;
      const apiError = toApiError(error);
      if (apiError.status === 400 && apiError.code === 'INVALID_PASSWORD') {
        throw new ApiError(400, apiError.code, apiError.message, {
          currentPassword: ["That isn't your current password."],
        });
      }
      throw apiError;
    },
  });
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <FormCard title="Password" {...cardProps} saveLabel="Change password">
      {/* For password managers: the account this password belongs to. */}
      <input type="text" name="username" autoComplete="username" hidden readOnly />
      <Field id="current-password" label="Current password" error={errors.currentPassword?.message}>
        {({ invalid, ...aria }) => (
          <Input
            type="password"
            autoComplete="current-password"
            invalid={invalid}
            {...aria}
            {...register('currentPassword')}
          />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="new-password" label="New password" error={errors.newPassword?.message}>
          {({ invalid, ...aria }) => (
            <Input
              type="password"
              autoComplete="new-password"
              invalid={invalid}
              {...aria}
              {...register('newPassword')}
            />
          )}
        </Field>
        <Field
          id="confirm-password"
          label="New password again"
          error={errors.confirmPassword?.message}
        >
          {({ invalid, ...aria }) => (
            <Input
              type="password"
              autoComplete="new-password"
              invalid={invalid}
              {...aria}
              {...register('confirmPassword')}
            />
          )}
        </Field>
      </div>
      <p className="-mt-2 t-small text-muted">At least 12 characters.</p>
      <Checkbox
        id="sign-out-others"
        label="Sign out every other browser"
        {...register('signOutOtherBrowsers')}
      />
    </FormCard>
  );
}
