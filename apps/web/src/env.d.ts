interface ImportMetaEnv {
  /** API base URL: content at build time, the contact form at run time. Unset: seed fixture. */
  readonly PUBLIC_API_URL?: string;
  /** This site's public URL (canonical links, sitemap, Open Graph). */
  readonly PUBLIC_SITE_URL?: string;
  /** The Studio (admin) URL for the footer's Admin link. */
  readonly PUBLIC_ADMIN_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
