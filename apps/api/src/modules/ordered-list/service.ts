import type { View } from '@portfolio/shared';
import { and, asc, eq, getTableColumns, inArray, max, ne, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Database } from '../../db/client';
import { HttpError } from '../../middleware/errors';

/**
 * A table of things the admin lists, edits and drags into order (skills, passions, projects, …).
 * Every such table has `id` and `display_order`; some also have `view`.
 */
export interface OrderedListResource<T extends PgTable = PgTable> {
  table: T;
  /** Name used in messages, e.g. "Skill". */
  label: string;
  /** A yes/no column (camelCase key) that at most one row may have switched on. */
  exclusiveFlag?: string;
}

type Row = Record<string, unknown>;
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

function columnsOf(table: PgTable) {
  const columns = getTableColumns(table) as Record<string, PgColumn>;
  const { id, displayOrder } = columns;
  if (!id || !displayOrder) throw new Error('Ordered list tables need id and display_order.');
  return { columns, id, displayOrder, view: columns.view };
}

const notFound = (label: string) => new HttpError(404, 'NOT_FOUND', `${label} not found.`);

export async function listRows(
  db: Database,
  { table }: OrderedListResource,
  view?: View,
): Promise<Row[]> {
  const { id, displayOrder, view: viewColumn } = columnsOf(table);
  const where = view && viewColumn ? eq(viewColumn, view) : undefined;
  return (await db.select().from(table).where(where).orderBy(asc(displayOrder), asc(id))) as Row[];
}

export async function getRow(db: Database, resource: OrderedListResource, rowId: string) {
  const { id } = columnsOf(resource.table);
  const [row] = (await db.select().from(resource.table).where(eq(id, rowId))) as Row[];
  if (!row) throw notFound(resource.label);
  return row;
}

/** Switches the flag off on every other row, so only the row being saved has it. */
async function clearExclusiveFlag(
  tx: Transaction,
  { table, exclusiveFlag }: OrderedListResource,
  values: Row,
  exceptId?: string,
) {
  if (!exclusiveFlag || values[exclusiveFlag] !== true) return;
  const { columns, id } = columnsOf(table);
  const flag = columns[exclusiveFlag];
  if (!flag) return;
  const conditions: SQL[] = [eq(flag, true)];
  if (exceptId) conditions.push(ne(id, exceptId));
  await tx
    .update(table)
    .set({ [exclusiveFlag]: false } as Partial<PgTable['$inferInsert']>)
    .where(and(...conditions));
}

/** Adds a row at the end of its list (per view when the table has one). */
export async function createRow(db: Database, resource: OrderedListResource, values: Row) {
  const { displayOrder, view: viewColumn } = columnsOf(resource.table);
  return db.transaction(async (tx) => {
    await clearExclusiveFlag(tx, resource, values);
    const scope =
      viewColumn && typeof values.view === 'string' ? eq(viewColumn, values.view) : undefined;
    const [last] = await tx
      .select({ value: max(displayOrder) })
      .from(resource.table)
      .where(scope);
    const nextOrder = typeof last?.value === 'number' ? last.value + 1 : 0;
    const [row] = (await tx
      .insert(resource.table)
      .values({ ...values, displayOrder: nextOrder } as PgTable['$inferInsert'])
      .returning()) as Row[];
    return row as Row;
  });
}

export async function updateRow(
  db: Database,
  resource: OrderedListResource,
  rowId: string,
  values: Row,
) {
  const { id } = columnsOf(resource.table);
  return db.transaction(async (tx) => {
    await clearExclusiveFlag(tx, resource, values, rowId);
    const [row] = (await tx
      .update(resource.table)
      .set(values as Partial<PgTable['$inferInsert']>)
      .where(eq(id, rowId))
      .returning()) as Row[];
    if (!row) throw notFound(resource.label);
    return row;
  });
}

export async function deleteRow(db: Database, resource: OrderedListResource, rowId: string) {
  const { id } = columnsOf(resource.table);
  const deleted = await db.delete(resource.table).where(eq(id, rowId)).returning({ id });
  if (deleted.length === 0) throw notFound(resource.label);
}

/** Saves a new order: `ids[0]` is shown first. Every id must exist. */
export async function reorderRows(db: Database, resource: OrderedListResource, ids: string[]) {
  if (new Set(ids).size !== ids.length) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Each item can appear only once.');
  }
  const { id } = columnsOf(resource.table);
  await db.transaction(async (tx) => {
    const found = await tx.select({ id }).from(resource.table).where(inArray(id, ids));
    if (found.length !== ids.length) throw notFound(resource.label);
    for (const [index, rowId] of ids.entries()) {
      await tx
        .update(resource.table)
        .set({ displayOrder: index } as Partial<PgTable['$inferInsert']>)
        .where(eq(id, rowId));
    }
  });
}
