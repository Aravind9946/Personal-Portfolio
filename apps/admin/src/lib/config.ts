/**
 * Build-time settings (Vite `VITE_*` variables; see apps/admin/.env.example).
 * VITE_API_URL is empty in development: the Vite proxy sends /api to the API on :4000.
 */
export const apiBaseUrl: string = import.meta.env.VITE_API_URL ?? '';

/** The public website, for "View site" and "Back to website". */
export const siteUrl: string = import.meta.env.VITE_SITE_URL || 'http://localhost:4321';
