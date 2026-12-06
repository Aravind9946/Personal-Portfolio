import { aboutTerminalCommandInputSchema } from '@portfolio/shared';
import { Controller } from 'react-hook-form';
import type { AboutTerminalCommand } from '../../lib/types';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { StringListEditor } from '../forms/StringListEditor';
import { useRowForm } from '../forms/use-row-form';
import { Checkbox, Field, Input } from '../ui';

/** A command chip in the About terminal and the lines it prints. */
export function TerminalCommandForm(props: RowFormProps<AboutTerminalCommand>) {
  const { row } = props;
  const { form, rowProps } = useRowForm(props, aboutTerminalCommandInputSchema, {
    commandText: row?.commandText ?? '',
    outputLines: row?.outputLines ?? [''],
    isShownFirst: row?.isShownFirst ?? false,
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const id = `command-${row?.id ?? 'new'}`;

  return (
    <RowForm label={row ? `Command ${row.commandText}` : 'New command'} {...rowProps}>
      <Field id={`${id}-text`} label="Command" error={errors.commandText?.message}>
        {({ invalid, ...aria }) => (
          <Input
            invalid={invalid}
            className="h-10"
            placeholder="whoami"
            {...aria}
            {...register('commandText')}
          />
        )}
      </Field>
      <Controller
        control={control}
        name="outputLines"
        render={({ field }) => (
          <StringListEditor
            label="Output"
            itemLabel="Line"
            addLabel="Add line"
            max={20}
            values={field.value ?? []}
            onChange={field.onChange}
            errors={(errors.outputLines as { message?: string }[] | undefined)?.map?.(
              (e) => e?.message,
            )}
          />
        )}
      />
      <Checkbox id={`${id}-first`} label="Run this command first" {...register('isShownFirst')} />
    </RowForm>
  );
}
