# CLAUDE.md

Personal portfolio (public site) + "Studio" admin panel to manage its content.
Design source of truth: [docs/DESIGN.md](docs/DESIGN.md). Technical plan and milestones: [docs/PLAN.md](docs/PLAN.md).
Production setup and security headers: [docs/DEPLOY.md](docs/DEPLOY.md).
Original design PDFs: `/design` (read-only).

## Rules (always)

- **Never read, print, cat, echo or log `.env` files or environment variables.** Don't run `env`, `printenv`,
  `echo $VAR`, or `Get-ChildItem Env:`, and don't open `.env*` files. Only `.env.example` files (names, no values) may be read or edited.
- **Never ask the user for secret values.** Refer to variables by name only (e.g. "set `DATABASE_URL`").
  Never hard-code secrets, tokens or credentials in code, tests, fixtures or docs.
- **Follow docs/DESIGN.md exactly for visual decisions** (colours, type, spacing, copy, motion). Use the
  tokens, not raw hex values. If the design is unclear or missing something, **ask** before inventing.
- **Work one milestone at a time** (docs/PLAN.md §15). Before saying a milestone is done, run
  `pnpm lint`, `pnpm typecheck` and `pnpm test` (and `pnpm build` when the milestone touches builds), and report
  the real results. One commit per milestone; commit only when the user asks.

## Stack

- **Monorepo:** pnpm workspaces, Node 22, TypeScript (strict) everywhere.
- **apps/web:** Astro (static output) + React islands; Tailwind CSS v4; GSAP + ScrollTrigger; Lenis; must respect
  `prefers-reduced-motion`; SEO meta + Open Graph; content fetched from the API at build time.
- **apps/admin:** React + Vite SPA; React Router; TanStack Query; React Hook Form + zod; Better Auth client; Tailwind v4.
- **apps/api:** Express + TypeScript; PostgreSQL via Drizzle ORM (+ drizzle-kit migrations); Better Auth
  (email + password, single admin, sign-up disabled); helmet, CORS allowlist, express-rate-limit; zod on every input;
  media on Cloudflare R2 (signed PUT) with local-disk driver for dev.
- **packages/shared:** zod schemas + inferred types, enums, upload limits. Used by all apps.
- **packages/tokens:** design tokens as CSS variables + Tailwind `@theme` mapping.
- **packages/config:** shared tsconfig, eslint (flat), prettier.
- **Tests:** Vitest (+ Supertest for API, Testing Library + MSW for React). **CI:** GitHub Actions.

## Folder layout

```
apps/web        Astro site: src/{layouts,pages,sections,islands,motion,lib,styles}
apps/admin      React SPA: src/{routes,components/{ui,layout},lib/{queries}}
apps/api        Express: src/{db/schema,modules/<resource>,middleware,storage,scripts}, drizzle/ (migrations)
packages/shared zod schemas & types
packages/tokens tokens.css, theme.css
packages/config tsconfig / eslint / prettier presets
docs/           DESIGN.md, PLAN.md, DEPLOY.md
design/         source PDFs (do not modify)
```

## Commands (root)

```
pnpm install
docker compose up -d          # local Postgres on 127.0.0.1:5433 (dbs: portfolio, portfolio_test)
pnpm dev                      # api :4000, admin :5173, web :4321
pnpm lint                     # eslint + prettier --check
pnpm typecheck                # tsc -b + astro check
pnpm test                     # vitest across workspaces (api needs TEST_DATABASE_URL)
pnpm build
pnpm db:generate              # drizzle-kit generate (after schema changes)
pnpm db:migrate
pnpm db:seed                  # empty db only; `pnpm db:seed --reset` replaces content (keeps messages, media)
pnpm --filter api create-admin   # reads ADMIN_EMAIL / ADMIN_PASSWORD from env
pnpm --filter <app> <script>     # run one app's script
```

## Coding conventions

- TypeScript strict; no `any` (use `unknown` + zod). ESM everywhere. Named exports (default export only where a framework requires it).
- **Validation lives in `packages/shared`.** API and admin forms import the same zod schema; never duplicate a shape.
- API modules: `router.ts` (HTTP + validation) → `service.ts` (logic + Drizzle). No DB calls in routers.
  Error shape `{ error: { code, message, fields? } }`. Protected routes use `requireAdmin`.
- DB: snake_case columns, camelCase in TS; every schema change goes through a generated, committed migration. Never edit applied migrations.
- **DB naming: plain, human-readable English** (full rules and every table in docs/PLAN.md §4):
  - Tables are plural and named after what they hold on the website (`work_experience`, `contact_form_messages`, `uploaded_files`).
  - No jargon or abbreviations in names: no "persona", "eyebrow", "CTA", "OG", "meta", "kind", "slug".
  - Columns say what the value is and whose it is (`company_name`, `sender_email`, not `organisation`, `email`).
  - Units go in the name (`file_size_bytes`, `width_px`, `duration_seconds`).
  - Yes/no columns start with `is_` or `show_`.
  - Links to another table end in `_id` and name the target (`profile_photo_id`).
  - Dates end in `_date`, timestamps in `_at`.
  - The two sides of the site are `view` = `'developer'` / `'creator'`.
  - API fields and form fields reuse the column names in camelCase (`company_name` → `companyName`).
- Styling: Tailwind utilities that map to tokens (`bg-surface`, `text-muted`, `text-accent`), plus the type classes
  (`t-display`, `t-h2`, `t-eyebrow`, …). No raw hex colours in components.
- Motion: only in `apps/web/src/motion/*`, always inside `gsap.matchMedia()` with a reduced-motion branch; clean up on page swap.
- Accessibility: semantic HTML, visible focus rings, keyboard support for tabs/toggles/sliders, alt text on media.
- Components: small, typed props; files `PascalCase.tsx` for components, `kebab-case.ts` for modules.
- Tests sit next to code as `*.test.ts(x)`. Add or update tests with every behaviour change.
- Copy text comes from DESIGN.md / the database, never invented.
- Commits: conventional style (`feat(api): …`, `chore: …`), one per milestone.
