import { zodResolver } from '@hookform/resolvers/zod';
import { type SignInInput, signInSchema } from '@portfolio/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { Button, Checkbox, Field, Input, Logo } from '../components/ui';
import { ApiError, fallbackErrorMessage } from '../lib/api';
import { authClient, toApiError } from '../lib/auth-client';
import { siteUrl } from '../lib/config';
import { sessionQuery } from '../lib/queries/session';
import { safeNextPath } from '../lib/safe-next';

/** Sign in (DESIGN.md §4.1): brand panel left, form right; stacks below 1024px, form first. */
export function SignIn() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const { error } = await authClient.signIn.email(values);
      if (error) throw toApiError(error);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : fallbackErrorMessage);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey });
    await navigate(safeNextPath(searchParams.get('next')), { replace: true });
  });

  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-2">
      {/* Brand */}
      <section
        aria-label="ARAVIND Studio"
        className="relative order-2 flex min-h-[28rem] flex-col justify-between overflow-hidden border-t border-border p-8 lg:order-1 lg:min-h-dvh lg:border-t-0 lg:border-r lg:p-12 lg:pb-40"
      >
        <Logo className="relative z-10" />
        <HorizonArc />
        <div className="relative z-10 max-w-xl">
          <p className="t-eyebrow text-accent-text">Studio</p>
          {/* Measured ~44px in the sign-in design (smaller than the site h1). */}
          <h1 className="mt-3 t-h1 text-text lg:text-[2.75rem]">
            Your site, your story.
            <br />
            Keep it fresh.
          </h1>
          <p className="mt-4 t-body text-muted">
            Update your photo, skills, experience and videos.
            <br />
            Changes go live when you publish.
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="order-1 flex items-center justify-center px-5 py-16 lg:order-2">
        <div className="w-full max-w-[400px]">
          <h2 className="t-page-title text-text lg:text-[2rem]">Welcome back</h2>
          <p className="mt-2 t-body-sm text-muted">Sign in to manage your website.</p>

          <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
            {formError && (
              <p
                role="alert"
                className="rounded-sm border border-danger px-4 py-3 t-body-sm text-danger"
              >
                {formError}
              </p>
            )}
            <Field id="email" label="Email" error={errors.email?.message}>
              {({ invalid, ...aria }) => (
                <Input
                  type="email"
                  autoComplete="username"
                  placeholder="you@example.com"
                  invalid={invalid}
                  {...aria}
                  {...register('email')}
                />
              )}
            </Field>
            <Field id="password" label="Password" error={errors.password?.message}>
              {({ invalid, ...aria }) => (
                <Input
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  invalid={invalid}
                  {...aria}
                  {...register('password')}
                />
              )}
            </Field>
            <Checkbox id="remember-me" label="Keep me signed in" {...register('rememberMe')} />
            <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <p className="mt-4 flex items-center gap-3 rounded-sm border border-border bg-surface px-4 py-3 t-small text-muted">
            <Lock aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
            Private area: only you can sign in here.
          </p>
          <p className="mt-6 text-center">
            <a
              href={siteUrl}
              className="t-body-sm text-accent-text underline underline-offset-4 hover:text-text"
            >
              ← Back to website
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}

/** The "sunrise": a large circle whose top edge glows behind the headline (decorative). */
function HorizonArc() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div
        className="absolute left-1/2 aspect-square w-[160%] -translate-x-1/2 rounded-full bg-bg"
        style={{
          top: '46%',
          border: '1.5px solid color-mix(in srgb, var(--hero-rim) 60%, transparent)',
          boxShadow:
            '0 -40px 120px -20px color-mix(in srgb, var(--hero-glow) 55%, transparent), inset 0 40px 80px -40px color-mix(in srgb, var(--hero-glow) 35%, transparent)',
        }}
      />
    </div>
  );
}
