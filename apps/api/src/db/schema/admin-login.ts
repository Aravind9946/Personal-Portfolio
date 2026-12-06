import { boolean, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { standardColumns } from './columns';

/**
 * Admin login tables (docs/PLAN.md §4.2). Better Auth reads and writes these through the
 * `modelName` / `fields` mapping in src/auth.ts, so the database keeps plain-English names.
 */

/** The admin (one row; sign-up is disabled, the row is made by `create-admin`). */
export const adminUsers = pgTable('admin_users', {
  ...standardColumns,
  adminName: text('admin_name').notNull(),
  adminEmail: text('admin_email').notNull().unique(),
  isEmailVerified: boolean('is_email_verified').notNull().default(false),
  profilePictureUrl: text('profile_picture_url'),
});

/** One row per signed-in browser. */
export const loginSessions = pgTable(
  'login_sessions',
  {
    ...standardColumns,
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    sessionToken: text('session_token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    browserUserAgent: text('browser_user_agent'),
  },
  (table) => [index('login_sessions_admin_user').on(table.adminUserId)],
);

/**
 * The hashed password linked to the admin (`login_method` = 'credential').
 * The token columns are only used by social sign-in, which this site doesn't have;
 * Better Auth expects them to exist.
 */
export const loginPasswords = pgTable(
  'login_passwords',
  {
    ...standardColumns,
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    loginMethod: text('login_method').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    passwordHash: text('password_hash'),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    grantedScopes: text('granted_scopes'),
  },
  (table) => [index('login_passwords_admin_user').on(table.adminUserId)],
);

/** Short-lived tokens (password reset, only if an email provider is added: DESIGN.md Q15). */
export const verificationCodes = pgTable(
  'verification_codes',
  {
    ...standardColumns,
    lookupKey: text('lookup_key').notNull(),
    codeValue: text('code_value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('verification_codes_lookup_key').on(table.lookupKey)],
);
