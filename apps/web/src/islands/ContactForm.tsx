import { zodResolver } from '@hookform/resolvers/zod';
import {
  contactFormSchema,
  reasonForContactValues,
  viewValues,
  type ContactForm as ContactFormValues,
  type ContactFormInput,
  type View,
} from '@portfolio/shared';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { reasonLabels, sideLabels } from '../lib/contact-labels';
import { buttonClass } from '../lib/ui';

// zod's speed-up probes `new Function`, which the Content-Security-Policy forbids (docs/DEPLOY.md).
z.config({ jitless: true });

interface Props {
  /** API base URL (`PUBLIC_API_URL`); the form posts to `/api/public/contact`. */
  apiUrl: string;
  defaultSide: View;
  /** Message placeholder per side, from each side's Contact texts in the Studio. */
  placeholders: Record<View, string>;
}

const fallbackMessage = "Couldn't send your message. Please try again, or email me directly.";

const fieldClass =
  'w-full rounded-sm border border-border bg-sunken px-4 py-3 t-body-sm text-text transition-colors focus:border-accent-border focus:outline-none focus-visible:outline-2 focus-visible:outline-focus aria-invalid:border-danger';
const chipClass =
  'relative inline-flex cursor-pointer items-center justify-center rounded-full border border-border bg-surface px-4 py-2.5 t-chip text-muted transition-colors hover:text-text has-checked:border-accent-border has-checked:bg-accent-tint has-checked:text-text dark:has-checked:bg-selected has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus';

type ErrorBody = { error?: { message?: string; fields?: Record<string, string> } };

/**
 * Contact form (DESIGN.md §3.7): reason and side chips, name, email, message. Validated with the
 * shared schema, posted to the API. Sending / sent / failed states as agreed for design gap §3.7.
 */
export function ContactForm({ apiUrl, defaultSide, placeholders }: Props) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInput, unknown, ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: contactFormDefaults(defaultSide),
  });
  const reason = watch('reasonForContact');
  const side = watch('interestedIn');

  const onSubmit = async (values: ContactFormValues) => {
    setFailure(null);
    try {
      const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/public/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) {
        setSentTo(values.senderEmail);
        return;
      }
      const body = (await response.json().catch(() => ({}))) as ErrorBody;
      for (const [name, message] of Object.entries(body.error?.fields ?? {})) {
        if (name in values) setError(name as keyof ContactFormInput, { message });
      }
      setFailure(body.error?.message || fallbackMessage);
    } catch {
      setFailure(fallbackMessage);
    }
  };

  if (sentTo) {
    return (
      <div role="status" className="flex h-full flex-col items-start justify-center gap-3 py-6">
        <p className="t-h3 text-text">Thanks, your message is on its way.</p>
        <p className="t-body-sm text-muted">I&apos;ll reply to {sentTo} soon.</p>
        <button
          type="button"
          className={`${buttonClass.secondary} mt-3`}
          onClick={() => {
            setSentTo(null);
            reset({
              ...contactFormDefaults(defaultSide),
              reasonForContact: reason,
              interestedIn: side,
            });
          }}
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <fieldset>
        <legend className="t-label text-text">1 · Why are you reaching out?</legend>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {reasonForContactValues.map((value) => (
            <label key={value} className={chipClass}>
              <input
                type="radio"
                value={value}
                className="sr-only"
                {...register('reasonForContact')}
              />
              {reasonLabels[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="t-label text-text">2 · Which side of me?</legend>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {viewValues.map((value) => (
            <label key={value} className={chipClass}>
              <input type="radio" value={value} className="sr-only" {...register('interestedIn')} />
              {sideLabels[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" error={errors.senderName?.message}>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="name"
              className={fieldClass}
              {...register('senderName')}
            />
          )}
        </Field>
        <Field label="Email" error={errors.senderEmail?.message}>
          {(props) => (
            <input
              {...props}
              type="email"
              autoComplete="email"
              className={fieldClass}
              {...register('senderEmail')}
            />
          )}
        </Field>
      </div>

      <Field label="Message" error={errors.messageText?.message}>
        {(props) => (
          <textarea
            {...props}
            rows={5}
            placeholder={placeholders[side]}
            className={`${fieldClass} min-h-32 resize-y`}
            {...register('messageText')}
          />
        )}
      </Field>

      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </label>
      </div>

      {failure && (
        <p role="alert" className="rounded-sm border border-danger px-4 py-3 t-body-sm text-danger">
          {failure}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className={`${buttonClass.primary} w-full sm:w-auto sm:self-start`}
      >
        {isSubmitting ? (
          <>
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
            />
            Sending…
          </>
        ) : (
          <>Send · {reasonLabels[reason]} →</>
        )}
      </button>
    </form>
  );
}

function contactFormDefaults(side: View): ContactFormInput {
  return {
    reasonForContact: 'job_opportunity',
    interestedIn: side,
    senderName: '',
    senderEmail: '',
    messageText: '',
    website: '',
  };
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (props: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
}) {
  const id = `contact-${label.toLowerCase()}`;
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="t-label text-text">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="t-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
