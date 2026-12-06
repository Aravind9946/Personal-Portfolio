import { getTableColumns } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Database } from '../../db/client';

type Row = Record<string, unknown>;

/** Columns the admin never sends: managed by the database. */
const managed = new Set(['id', 'createdAt', 'updatedAt']);

/**
 * Tables that always hold exactly one row (website_settings, my_profile, before_after_showcase).
 * GET returns the row (or null before it exists); PUT creates or updates it.
 */
export async function getSingleRow(db: Database, table: PgTable): Promise<Row | null> {
  const [row] = (await db.select().from(table).limit(1)) as Row[];
  return row ?? null;
}

export async function saveSingleRow(db: Database, table: PgTable, values: Row): Promise<Row> {
  const columns = getTableColumns(table) as Record<string, PgColumn>;
  const allowed = Object.fromEntries(
    Object.entries(values).filter(([key]) => key in columns && !managed.has(key)),
  );
  return db.transaction(async (tx) => {
    const [existing] = (await tx.select().from(table).limit(1).for('update')) as Row[];
    if (existing) {
      const [row] = (await tx
        .update(table)
        .set(allowed as Partial<PgTable['$inferInsert']>)
        .returning()) as Row[];
      return row as Row;
    }
    const [row] = (await tx
      .insert(table)
      .values(allowed as PgTable['$inferInsert'])
      .returning()) as Row[];
    return row as Row;
  });
}
