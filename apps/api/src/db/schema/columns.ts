import { sql } from 'drizzle-orm';
import { integer, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** `id`, `created_at`, `updated_at`: on every table (docs/PLAN.md §4.1). */
export const standardColumns = {
  id: uuid('id').primaryKey().defaultRandom(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    // The database clock, like the default: the API and the database may not agree on the time.
    .$onUpdate(() => sql`now()`),
};

/** Lists the admin can reorder. Lower = shown first. */
export const displayOrder = () => integer('display_order').notNull().default(0);

/** A text field that is empty rather than null when not filled in. */
export const plainText = (name: string) => text(name).notNull().default('');

/** A list of text lines (Postgres `text[]`), empty by default. */
export const textList = (name: string) =>
  text(name)
    .array()
    .notNull()
    .default(sql`'{}'::text[]`);

/** Unique index on a constant: the table can only ever hold one row. */
export const singleRowExpression = sql`(true)`;
