import type { FieldValues } from 'react-hook-form';
import type { z } from 'zod';
import { apiFetch } from '../../lib/api';
import { json } from '../../lib/queries/content';
import type { RowFormProps } from './RowListCard';
import { useSaveForm } from './use-save-form';

/** `useSaveForm` for one list item: POST when new, PATCH otherwise. */
export function useRowForm<
  Row extends { id: string },
  Schema extends z.ZodType<FieldValues, FieldValues>,
>(props: RowFormProps<Row>, schema: Schema, values: z.input<Schema>) {
  const { row, resource, onSaved, onDirtyChange } = props;
  const result = useSaveForm({
    schema,
    values,
    onDirtyChange,
    save: async (body) => {
      await (row
        ? apiFetch(`/api/admin/${resource}/${row.id}`, json('PATCH', body))
        : apiFetch(`/api/admin/${resource}`, json('POST', body)));
      onSaved();
    },
  });
  return {
    ...result,
    rowProps: {
      ...result.cardProps,
      isNew: row === null,
      onCancel: props.onCancel,
      onDelete: props.onDelete,
    },
  };
}
