import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { View } from '@portfolio/shared';
import { ChevronDown, Plus } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import { useDirtyForms } from '../../lib/use-dirty-forms';
import { Button, Card, ConfirmDialog, useToast } from '../ui';
import { SortableList } from './SortableList';

export interface RowFormProps<Row> {
  /** `null` while adding a new item. */
  row: Row | null;
  resource: string;
  /** The side the list belongs to, for lists kept per side. */
  view?: View;
  onSaved: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/**
 * A card listing the items of one resource (`/api/admin/<resource>`): each item is edited in
 * place, dragged to reorder (saved at once), deleted after a confirm, or added at the end.
 * With `summary`, items show one line each and open to edit (for long lists).
 */
export function RowListCard<Row extends { id: string }>({
  title,
  description,
  resource,
  addLabel,
  itemLabel,
  max,
  itemName,
  renderForm,
  onDirtyChange,
  view,
  summary,
  emptyText = 'Nothing here yet.',
}: {
  title: string;
  description?: string;
  resource: string;
  addLabel: string;
  /** "command", "link"… used in messages. */
  itemLabel: string;
  max: number;
  itemName: (row: Row) => string;
  renderForm: (props: RowFormProps<Row>) => ReactNode;
  onDirtyChange: (dirty: boolean) => void;
  view?: View;
  summary?: (row: Row) => ReactNode;
  emptyText?: string;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const query = queries.list<Row>(resource, view);
  const { data: rows = [], isPending } = useQuery(query);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const { isDirty, report } = useDirtyForms();

  const present = useMemo(
    () => [...rows.map((row) => row.id), ...(adding ? ['new'] : [])],
    [rows, adding],
  );
  const dirty = isDirty(present);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const reorder = async (next: Row[]) => {
    const before = rows;
    queryClient.setQueryData(query.queryKey, next);
    try {
      await apiFetch(
        `/api/admin/${resource}/reorder`,
        json('PUT', { ids: next.map((row) => row.id) }),
      );
    } catch {
      queryClient.setQueryData(query.queryKey, before);
      toast.error("The new order couldn't be saved. Try again.");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/${resource}/${deleting.id}`, json('DELETE'));
      queryClient.setQueryData<Row[]>(query.queryKey, (all) =>
        all?.filter((row) => row.id !== deleting.id),
      );
      toast.success('Deleted.');
      setDeleting(null);
    } catch {
      toast.error(`The ${itemLabel} couldn't be deleted. Try again.`);
    } finally {
      setBusy(false);
    }
  };

  const formProps = (row: Row | null): RowFormProps<Row> => ({
    row,
    resource,
    view,
    onSaved: () => {
      if (!row) setAdding(false);
      void queryClient.invalidateQueries({ queryKey: query.queryKey });
    },
    onCancel: () => setAdding(false),
    onDelete: () => row && setDeleting(row),
    onDirtyChange: report(row?.id ?? 'new'),
  });

  return (
    <Card>
      <section aria-label={title} className="flex flex-col gap-4">
        <div>
          <h2 className="t-card-title text-text">{title}</h2>
          {description && <p className="mt-1 t-small text-muted">{description}</p>}
        </div>
        {!isPending && rows.length === 0 && !adding && (
          <p className="t-body-sm text-muted">{emptyText}</p>
        )}
        {rows.length > 0 && (
          <SortableList
            items={rows}
            label={title}
            itemName={itemName}
            onReorder={(next) => void reorder(next)}
          >
            {(row) =>
              summary ? (
                <CollapsibleRow title={itemName(row)} summary={summary(row)}>
                  {renderForm(formProps(row))}
                </CollapsibleRow>
              ) : (
                renderForm(formProps(row))
              )
            }
          </SortableList>
        )}
        {adding && (
          <div className="rounded-md border border-border-strong bg-surface p-3">
            {renderForm(formProps(null))}
          </div>
        )}
        {!adding && rows.length < max && (
          <Button variant="secondary" className="self-start" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
            {addLabel}
          </Button>
        )}
      </section>
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete this ${itemLabel}?`}
        message={
          deleting
            ? `“${itemName(deleting)}” will be removed from the site. This can't be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </Card>
  );
}

/** One line with an Edit toggle; the form stays mounted once opened so edits aren't lost. */
function CollapsibleRow({
  title,
  summary,
  children,
}: {
  title: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">{summary}</div>
        <Button
          variant="ghost"
          aria-expanded={open}
          aria-label={`Edit ${title}`}
          onClick={() => {
            setOpen(!open);
            setOpened(true);
          }}
        >
          Edit
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`}
            strokeWidth={1.5}
          />
        </Button>
      </div>
      {opened && (
        <div hidden={!open} className="border-t border-border pt-3">
          {children}
        </div>
      )}
    </div>
  );
}
