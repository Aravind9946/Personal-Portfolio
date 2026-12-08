import { publishStatusValues, type View, workExperienceInputSchema } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray } from 'react-hook-form';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { MonthInput } from '../components/experience/MonthInput';
import { FormCard } from '../components/forms/FormCard';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { useSaveForm } from '../components/forms/use-save-form';
import { PageHeader } from '../components/layout/PageHeader';
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Field,
  Input,
  Select,
  Spinner,
  Textarea,
  useToast,
} from '../components/ui';
import { apiFetch } from '../lib/api';
import { useUnsavedChangesGuard } from '../lib/forms';
import { json, queries } from '../lib/queries/content';
import type { WorkExperienceEntry } from '../lib/types';

const statusOptions = publishStatusValues.map((value) => ({
  value,
  label: value === 'live' ? 'Live' : 'Draft',
}));

const maxHighlights = 8;

/** Add or edit one Experience entry (`/experience/new`, `/experience/:id`). */
export function ExperienceEntryPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isNew = id === undefined;
  const { data, isError } = useQuery({
    ...queries.workExperienceEntry(id ?? ''),
    enabled: !isNew,
    // A deleted entry gets its own message below.
    throwOnError: false,
  });

  if (!isNew && isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Experience" />
        <p className="t-body-sm text-muted">
          This entry doesn't exist any more.{' '}
          <Link to="/experience" className="text-accent">
            Back to Experience
          </Link>
        </p>
      </div>
    );
  }
  if (!isNew && !data) {
    return (
      <div role="status" aria-label="Loading" className="grid place-items-center py-24 text-muted">
        <Spinner className="size-6" />
      </div>
    );
  }
  const view: View = data?.view ?? (params.get('view') === 'creator' ? 'creator' : 'developer');
  return <ExperienceForm key={id ?? 'new'} entry={data ?? null} view={view} />;
}

function toValues(entry: WorkExperienceEntry | null, view: View) {
  return {
    view,
    jobTitle: entry?.jobTitle ?? '',
    companyName: entry?.companyName ?? '',
    companyNote: entry?.companyNote ?? '',
    extraInfo: entry?.extraInfo ?? '',
    shortDescription: entry?.shortDescription ?? '',
    badgeText: entry?.badgeText ?? '',
    startDate: entry?.startDate ?? null,
    endDate: entry?.endDate ?? null,
    isCurrentJob: entry?.isCurrentJob ?? false,
    isOpenByDefault: entry?.isOpenByDefault ?? false,
    publishStatus: entry?.publishStatus ?? 'draft',
    highlights: entry?.highlights.map(({ title, description }) => ({ title, description })) ?? [],
  };
}

function ExperienceForm({ entry, view }: { entry: WorkExperienceEntry | null; view: View }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const listPath = view === 'developer' ? '/experience' : '/experience?view=creator';

  const { form, cardProps } = useSaveForm({
    schema: workExperienceInputSchema,
    values: toValues(entry, view),
    save: async (body) => {
      const payload = { ...body, endDate: body.isCurrentJob ? null : body.endDate };
      if (entry) {
        const saved = await apiFetch<WorkExperienceEntry>(
          `/api/admin/work-experience/${entry.id}`,
          json('PATCH', payload),
        );
        queryClient.setQueryData(queries.workExperienceEntry(entry.id).queryKey, saved);
      } else {
        await apiFetch('/api/admin/work-experience', json('POST', payload));
        setLeaveTo(listPath);
      }
      await queryClient.invalidateQueries({ queryKey: ['work-experience', view] });
    },
  });
  const {
    register,
    control,
    watch,
    formState: { errors, isDirty },
  } = form;
  const highlights = useFieldArray({ control, name: 'highlights' });
  const isCurrentJob = watch('isCurrentJob');

  const blocker = useUnsavedChangesGuard(isDirty && leaveTo === null);
  useEffect(() => {
    if (leaveTo !== null) void navigate(leaveTo);
  }, [leaveTo, navigate]);

  const remove = async () => {
    if (!entry) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/work-experience/${entry.id}`, json('DELETE'));
      queryClient.removeQueries({ queryKey: queries.workExperienceEntry(entry.id).queryKey });
      await queryClient.invalidateQueries({ queryKey: ['work-experience', view] });
      toast.success('Deleted.');
      setLeaveTo(listPath);
    } catch {
      toast.error("The entry couldn't be deleted. Try again.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const side = view === 'developer' ? 'Developer' : 'Creator';

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={entry ? 'Edit entry' : 'New entry'}
        subtitle={
          <Link to={listPath} className="inline-flex items-center gap-1 hover:text-text">
            <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
            Experience · {side}
          </Link>
        }
        actions={
          entry && (
            <Button variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          )
        }
      />
      <FormCard
        title="Entry"
        {...cardProps}
        // A new entry can be submitted untouched, to show what's required.
        dirty={cardProps.dirty || !entry}
        saveLabel={entry ? 'Save changes' : 'Add entry'}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="job-title" label="Role" error={errors.jobTitle?.message}>
            {({ invalid, ...aria }) => (
              <Input invalid={invalid} {...aria} {...register('jobTitle')} />
            )}
          </Field>
          <Field id="company-name" label="Company" error={errors.companyName?.message}>
            {({ invalid, ...aria }) => (
              <Input invalid={invalid} {...aria} {...register('companyName')} />
            )}
          </Field>
          <Field id="company-note" label="Company note" error={errors.companyNote?.message}>
            {({ invalid, ...aria }) => (
              <Input
                invalid={invalid}
                placeholder="Formerly …"
                {...aria}
                {...register('companyNote')}
              />
            )}
          </Field>
          <Field id="extra-info" label="Extra info" error={errors.extraInfo?.message}>
            {({ invalid, ...aria }) => (
              <Input invalid={invalid} {...aria} {...register('extraInfo')} />
            )}
          </Field>
          <Field id="start-date" label="Start month" error={errors.startDate?.message}>
            {({ invalid, ...aria }) => (
              <Controller
                control={control}
                name="startDate"
                render={({ field }) => (
                  <MonthInput
                    invalid={invalid}
                    {...aria}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                  />
                )}
              />
            )}
          </Field>
          <Field id="end-date" label="End month" error={errors.endDate?.message}>
            {({ invalid, ...aria }) => (
              <Controller
                control={control}
                name="endDate"
                render={({ field }) => (
                  <MonthInput
                    invalid={invalid}
                    {...aria}
                    disabled={isCurrentJob}
                    value={isCurrentJob ? null : field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                  />
                )}
              />
            )}
          </Field>
        </div>
        <Checkbox
          id="is-current-job"
          label="I'm here now (shows “Present”)"
          {...register('isCurrentJob')}
        />
        <Field id="short-description" label="Summary" error={errors.shortDescription?.message}>
          {({ invalid, ...aria }) => (
            <Textarea invalid={invalid} rows={3} {...aria} {...register('shortDescription')} />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="badge-text" label="Badge" error={errors.badgeText?.message}>
            {({ invalid, ...aria }) => (
              <Input invalid={invalid} {...aria} {...register('badgeText')} />
            )}
          </Field>
          <Field id="publish-status" label="Status">
            {({ invalid, ...aria }) => (
              <Select
                invalid={invalid}
                options={statusOptions}
                {...aria}
                {...register('publishStatus')}
              />
            )}
          </Field>
        </div>
        <Checkbox
          id="is-open-by-default"
          label="Show details open on the site"
          {...register('isOpenByDefault')}
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 t-label text-text">Highlights</legend>
          {highlights.fields.map((row, index) => {
            const rowErrors = errors.highlights?.[index];
            return (
              <div key={row.id} className="flex flex-col gap-2 rounded-md border border-border p-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Field
                      id={`highlight-${index}-title`}
                      label={`Highlight ${index + 1} title`}
                      error={rowErrors?.title?.message}
                    >
                      {({ invalid, ...aria }) => (
                        <Input
                          invalid={invalid}
                          className="h-10"
                          {...aria}
                          {...register(`highlights.${index}.title`)}
                        />
                      )}
                    </Field>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove highlight ${index + 1}`}
                    onClick={() => highlights.remove(index)}
                  >
                    <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  </Button>
                </div>
                <Field
                  id={`highlight-${index}-description`}
                  label={`Highlight ${index + 1} text`}
                  error={rowErrors?.description?.message}
                >
                  {({ invalid, ...aria }) => (
                    <Textarea
                      invalid={invalid}
                      rows={2}
                      {...aria}
                      {...register(`highlights.${index}.description`)}
                    />
                  )}
                </Field>
              </div>
            );
          })}
          {highlights.fields.length < maxHighlights && (
            <Button
              variant="secondary"
              className="self-start"
              onClick={() => highlights.append({ title: '', description: '' })}
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
              Add highlight
            </Button>
          )}
        </fieldset>
      </FormCard>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this entry?"
        message={`“${entry?.jobTitle ?? ''}” will be removed from the site. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
