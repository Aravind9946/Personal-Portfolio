import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { type DefaultValues, type FieldValues, type Resolver, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { applyServerErrors } from '../../lib/forms';
import { useToast } from '../ui';

/**
 * React Hook Form + the shared zod schema + a save function. Loads `values` when they arrive,
 * maps API field errors onto fields, toasts "Saved", and reports `dirty` to the page guard.
 */
export function useSaveForm<Schema extends z.ZodType<FieldValues, FieldValues>>({
  schema,
  values,
  save,
  onDirtyChange,
  successMessage = 'Saved.',
  clearAfterSave = false,
}: {
  schema: Schema;
  values: z.input<Schema> | undefined;
  save: (data: z.output<Schema>) => Promise<unknown>;
  onDirtyChange?: (dirty: boolean) => void;
  successMessage?: string;
  /** Go back to `values` after saving instead of keeping what was saved (password forms). */
  clearAfterSave?: boolean;
}) {
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.input<Schema>, unknown, z.output<Schema>>({
    resolver: zodResolver(schema) as Resolver<z.input<Schema>, unknown, z.output<Schema>>,
    values: values as z.input<Schema> | undefined,
    defaultValues: values as DefaultValues<z.input<Schema>> | undefined,
    // A refetch must not wipe what the admin is typing.
    resetOptions: { keepDirtyValues: true },
  });
  // What Discard goes back to: the values last loaded or saved.
  const lastSaved = useRef(values);
  useEffect(() => {
    lastSaved.current = values;
  }, [values]);
  const { isDirty, isSubmitting } = form.formState;
  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const onSubmit = form.handleSubmit(async (data) => {
    setFormError(null);
    try {
      await save(data);
      if (!clearAfterSave) lastSaved.current = structuredClone(form.getValues());
      form.reset(lastSaved.current, { keepDirtyValues: false });
      toast.success(successMessage);
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError));
    }
  });

  return {
    form,
    formError,
    cardProps: {
      onSubmit: (event: React.FormEvent) => void onSubmit(event),
      dirty: isDirty,
      /** Nothing to show yet (the saved values are still loading). */
      loading: values === undefined,
      saving: isSubmitting,
      onDiscard: () => {
        setFormError(null);
        form.reset(lastSaved.current, { keepDirtyValues: false });
      },
      error: formError,
    },
  };
}
