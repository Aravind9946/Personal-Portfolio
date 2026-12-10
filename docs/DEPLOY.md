# Deploying to production

How to put the site, the Studio and the API online (docs/PLAN.md §14). Nothing here is deployed
automatically; follow the steps once, then every push to `main` redeploys the API and the site's
hosts rebuild on their own triggers.

**Secrets never go in git or in chat.** Every value below is typed into the host's dashboard (or a
local shell for one-off commands). This file names the variables only.

## What runs where

| Piece   | Host                      | Example address             | Config in the repo                                     |
| ------- | ------------------------- | --------------------------- | ------------------------------------------------------ |
| Site    | Cloudflare Pages (static) | `https://example.com`       | `apps/web/integrations/security-headers.mjs` (headers) |
| Studio  | Cloudflare Pages (SPA)    | `https://admin.example.com` | `apps/admin/public/_headers`, `apps/admin/functions/`  |
| API     | Render (Node web service) | `https://api.example.com`   | `render.yaml`                                          |
| DB      | Neon Postgres             | –                           | `apps/api/drizzle/` (migrations)                       |
| Uploads | Cloudflare R2             | `https://media.example.com` | CORS rule below                                        |

`example.com` stands for the real domain (not chosen yet). The Studio reaches the API through its own
address (`admin.example.com/api/*` → `api.example.com/api/*`, a Cloudflare Pages Function), so the
login cookie is first-party. The site calls the API directly, only for the contact form.

## 1. Database (Neon)

1. Create a project (pick the region closest to where Render will run the API) and a database.
2. Copy two connection strings from **Connection details**:
   - **pooled** (host contains `-pooler`): the API's `DATABASE_URL`;
   - **direct** (pooling off): `DIRECT_DATABASE_URL`, used only to apply migrations.
3. Both must end with `?sslmode=require`.

Migrations run on every API deploy (last step of Render's build command):

```bash
DATABASE_URL="$DIRECT_DATABASE_URL" pnpm --filter @portfolio/api db:migrate
```

## 2. Uploads (Cloudflare R2)

1. Create a bucket (e.g. `portfolio-media`).
2. **Settings → Custom domains**: connect `media.example.com`. That address is
   `MEDIA_PUBLIC_BASE_URL`. Keep the `r2.dev` public URL off.
3. **Manage R2 API tokens**: create a token with **Object Read & Write** on this bucket only. It gives
   `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`; the account id is `R2_ACCOUNT_ID`.
4. **Settings → CORS policy**: the Studio uploads straight to the bucket with a signed PUT, so only
   the Studio's origin may PUT:

```json
[
  {
    "AllowedOrigins": ["https://admin.example.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

Images and video are shown with plain `<img>` / `<video>` tags, which don't need a CORS rule.

## 3. API (Render)

1. **New → Blueprint**, pick this repository. Render reads `render.yaml` (free plan, health check
   `/api/health`, `NODE_ENV=production`, `TRUST_PROXY=1`, `STORAGE_DRIVER=r2`; it generates
   `BETTER_AUTH_SECRET` and `IP_HASH_SALT`).
2. Fill in the values it asks for:

| Variable                | Value                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Neon pooled connection string                                                          |
| `DIRECT_DATABASE_URL`   | Neon direct connection string (migrations only)                                        |
| `BETTER_AUTH_URL`       | the Studio's address, `https://admin.example.com` (where the browser signs in)         |
| `CORS_ORIGINS`          | `https://example.com,https://admin.example.com` (contact form; Studio's Origin header) |
| `MEDIA_PUBLIC_BASE_URL` | `https://media.example.com`                                                            |
| `R2_ACCOUNT_ID`         | from R2                                                                                |
| `R2_ACCESS_KEY_ID`      | from the R2 token                                                                      |
| `R2_SECRET_ACCESS_KEY`  | from the R2 token                                                                      |
| `R2_BUCKET`             | bucket name                                                                            |
| `DEPLOY_HOOK_URL`       | the site's deploy hook (step 5); leave empty until then, Publish answers 503           |

3. **Settings → Custom domains**: add `api.example.com`.
4. Check `https://api.example.com/api/health` answers `{"ok":true}`.

The free plan sleeps after ~15 minutes idle; the first request then takes 30–50 s. The site is
static, so only the contact form, site rebuilds and the Studio notice it (the build retries).

### First content and the admin account (once, from your computer)

The free plan has no shell, so run these locally against Neon's **direct** connection string. Type
the values into your own terminal; `read -s` keeps them out of the shell history and off screen.

```bash
read -s DATABASE_URL && export DATABASE_URL       # paste the Neon direct string, then Enter
pnpm db:seed                                      # empty database only
read -s ADMIN_PASSWORD && export ADMIN_PASSWORD   # 12+ characters
ADMIN_EMAIL=you@example.com pnpm --filter @portfolio/api create-admin
unset DATABASE_URL ADMIN_PASSWORD
```

`create-admin` also needs `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `CORS_ORIGINS` to be present
(from `apps/api/.env` is fine; the password hash doesn't depend on them).

## 4. Site (Cloudflare Pages)

**Workers & Pages → Create → Pages → Connect to Git**, this repository:

| Setting                | Value                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| Root directory         | `apps/web`                                                                                            |
| Build command          | `cd ../.. && corepack enable && pnpm install --frozen-lockfile && pnpm --filter @portfolio/web build` |
| Build output directory | `dist`                                                                                                |

Environment variables (Production):

| Variable                  | Value                                                 |
| ------------------------- | ----------------------------------------------------- |
| `NODE_VERSION`            | `22`                                                  |
| `SKIP_DEPENDENCY_INSTALL` | `1` (the build command installs the pnpm workspace)   |
| `PUBLIC_API_URL`          | `https://api.example.com` (content at build, contact) |
| `PUBLIC_SITE_URL`         | `https://example.com` (canonical links, sitemap, OG)  |
| `PUBLIC_ADMIN_URL`        | `https://admin.example.com` (footer's Admin link)     |

With `PUBLIC_API_URL` set, a build **fails** rather than publishing the seed copy if the API can't be
reached after three tries. Add the custom domain `example.com`.

**Deploy hook (for "Publish changes"):** Settings → Builds → Deploy hooks → add one for `main`. Its
URL is `DEPLOY_HOOK_URL` on Render. Treat it like a password.

## 5. Studio (Cloudflare Pages)

A second Pages project from the same repository:

| Setting                | Value                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Root directory         | `apps/admin` (Pages finds `functions/` here)                                                            |
| Build command          | `cd ../.. && corepack enable && pnpm install --frozen-lockfile && pnpm --filter @portfolio/admin build` |
| Build output directory | `dist`                                                                                                  |

Environment variables (Production):

| Variable                  | Value                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `NODE_VERSION`            | `22`                                                                                    |
| `SKIP_DEPENDENCY_INSTALL` | `1`                                                                                     |
| `VITE_SITE_URL`           | `https://example.com` ("View site")                                                     |
| `VITE_API_URL`            | leave **empty**: the Studio calls `/api` on its own address                             |
| `API_ORIGIN`              | `https://api.example.com`, read by `functions/api/[[path]].ts` at run time (https only) |

Without `API_ORIGIN` every `/api/*` request answers 503 "The Studio is not connected to the API yet."
Pages serves `index.html` for unknown paths (no `404.html`), which is what the SPA's routes need.
Add the custom domain `admin.example.com`.

## 6. After the first deploy

- [ ] `https://api.example.com/api/health` → `{"ok":true}`.
- [ ] Sign in at `https://admin.example.com`; the cookie is set for `admin.example.com`, `Secure`,
      `HttpOnly`, `SameSite=Lax` (browser dev tools → Application → Cookies).
- [ ] Upload an image in the Studio; it appears from `media.example.com`.
- [ ] Edit something, press **Publish changes**; the Pages build starts and the site shows the edit.
- [ ] Send the contact form on the site; the message appears in the Studio's inbox.
- [ ] Browser console on the site and the Studio: no Content-Security-Policy errors.
- [ ] `https://securityheaders.com` on both addresses.
- [ ] Remove `ADMIN_PASSWORD` from wherever you typed it.

## Security headers (review, M21)

| Where  | Set by                                          | Headers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Site   | `dist/_headers`, written after each build       | **CSP:** scripts from the site plus SHA-256 hashes of each inline script (theme bootstrap, island loaders); styles from the site plus inline; images and media from any https host; fonts self-hosted (small ones inlined as `data:`); fetch to the site and `PUBLIC_API_URL`; frames only `www.youtube-nocookie.com`; no plugins; nobody may frame the site. Also `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` turning off camera, microphone, location and payment, `COOP: same-origin` and HSTS. `/_astro/*` is cached for a year (file names change with content). |
| Studio | `apps/admin/public/_headers`                    | **CSP:** scripts only from the Studio (no inline scripts); fetch to itself and `*.r2.cloudflarestorage.com` (signed uploads); images and media from any https host plus `blob:` (previews); no frames. Also `X-Robots-Tag: noindex`, `Referrer-Policy: same-origin`, the same `nosniff`, frame, permissions, COOP and HSTS headers. `/assets/*` cached for a year.                                                                                                                                                                                                                                                                       |
| API    | `helmet()` + `noIndex` in `apps/api/src/app.ts` | helmet's defaults (CSP `default-src 'self'`, HSTS, `nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, CORP same-origin) and `X-Robots-Tag: noindex`. Locally served uploads get `nosniff` and `CORP: cross-origin`.                                                                                                                                                                                                                                                                                                                                                                                               |

Known trade-offs:

- **Inline styles are allowed** on the site and the Studio (Astro's scoped and view-transition
  styles, React `style` props). Inline **scripts** are not, except the hashed ones.
- **Images and media may come from any https host**, so a changed media domain needs no header
  change. Images can't run code.
- **Per-IP limits for Studio traffic:** requests pass through Cloudflare, then Render's proxy. With
  `TRUST_PROXY=1` the API sees a Cloudflare address, not the visitor's, for `admin.example.com/api/*`
  (raising it to 2 would let direct callers fake their address). Sign-in is still limited per
  email address (5 per 15 minutes), which is what protects the single admin account.
- Add `includeSubDomains; preload` to HSTS only once every subdomain is served over https.

## Dry-run builds (no hosts needed)

```bash
PUBLIC_SITE_URL=https://example.com pnpm --filter @portfolio/web build      # seed fixture content
VITE_SITE_URL=https://example.com pnpm --filter @portfolio/admin build
pnpm --filter @portfolio/api build && ls apps/api/dist
```

Check `apps/web/dist/_headers` and `apps/admin/dist/_headers` exist.
