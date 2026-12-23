# Personal Portfolio

[![CI](https://github.com/Aravind9946/Personal-Portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Aravind9946/Personal-Portfolio/actions/workflows/ci.yml)

My portfolio website, with **ARAVIND Studio**, the private admin panel I use to manage its content.

**Live site:** [aravindadk.com](https://aravindadk.com)

The site has two sides. **Developer** covers my work, experience and technical skills. **Creator** covers
my creative work and media. Visitors can switch between them, and between a dark and a light theme.

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Run it locally](#run-it-locally)
- [Environment variables](#environment-variables)
- [Commands](#commands)
- [Testing and CI](#testing-and-ci)
- [Deployment](#deployment)
- [Release process](#release-process)
- [Troubleshooting](#troubleshooting)
- [More documentation](#more-documentation)

## Features

**Website**

- Developer and Creator sides, each with its own sections and accent colour
- Dark and light themes
- Page animations that respect the visitor's reduced-motion setting
- Contact form
- Static pages with SEO and social sharing tags

**Studio**

- Editors for the profile, about, experience, skills, projects and creative sections
- Media library for images, video and other files
- Inbox for contact form messages
- **Publish changes** button that rebuilds the website
- One admin account; public sign-up is disabled

## How it works

```mermaid
flowchart LR
  Visitor --> Web[Website]
  Admin --> Studio
  Web -- contact form --> API
  Studio -- /api --> API
  API --> DB[(PostgreSQL)]
  Studio -- signed upload --> R2[(Cloudflare R2)]
  API -- Publish changes --> Hook[Deploy hook]
  Hook -- rebuilds --> Web
  API -- content at build time --> Web
```

- **The website is static.** It loads its content from the API while it is being built, so an edit saved in
  the Studio appears on the site only after **Publish changes** has rebuilt it.
- **The Studio calls `/api` on its own address.** In production, a Cloudflare Pages Function forwards those
  requests to the API, which keeps the login cookie first-party.
- **Uploads go straight from the browser to storage** through a short-lived signed URL. The API then checks
  the file's size and real type.

## Tech stack

| Part     | Built with                                                               |
| -------- | ------------------------------------------------------------------------ |
| Website  | Astro, React islands, Tailwind CSS v4, GSAP, Lenis                       |
| Studio   | React, Vite, React Router, TanStack Query, React Hook Form, Tailwind CSS |
| API      | Node.js, Express 5, Drizzle ORM, Better Auth, zod                        |
| Database | PostgreSQL                                                               |
| Storage  | Cloudflare R2 in production, local disk in development                   |
| Tooling  | TypeScript, pnpm workspaces, Vitest, ESLint, Prettier, GitHub Actions    |
| Hosting  | Cloudflare Pages (website, Studio), Render (API), Neon (database)        |

## Project structure

```
apps/
  web/        Website (Astro)
  admin/      ARAVIND Studio (React)
  api/        API (Express) and database migrations
packages/
  shared/     zod schemas and types used by every app
  tokens/     Design tokens (colours, type, spacing)
  config/     Shared TypeScript, ESLint and Prettier settings
docs/         Design, technical plan and deployment guide
```

## Run it locally

You need [Node.js 22 or newer](https://nodejs.org), [pnpm 10](https://pnpm.io/installation) and
[Docker](https://www.docker.com/products/docker-desktop/). The commands below are for Bash (Git Bash on
Windows).

**1. Get the code**

```bash
git clone https://github.com/Aravind9946/Personal-Portfolio.git
cd Personal-Portfolio
pnpm install
```

**2. Start PostgreSQL**

```bash
docker compose up -d
```

This creates two databases on `127.0.0.1:5433`: `portfolio` for development and `portfolio_test` for tests.

**3. Create the settings files**

`apps/api/.env`:

```dotenv
DATABASE_URL=postgresql://portfolio@127.0.0.1:5433/portfolio
TEST_DATABASE_URL=postgresql://portfolio@127.0.0.1:5433/portfolio_test
BETTER_AUTH_SECRET=<output of: openssl rand -hex 32>
BETTER_AUTH_URL=http://localhost:4000
CORS_ORIGINS=http://localhost:5173,http://localhost:4321
```

`apps/web/.env`:

```dotenv
PUBLIC_API_URL=http://localhost:4000
```

The Studio needs no settings file for local development.

**4. Create the tables and add the starting content**

```bash
pnpm db:migrate
pnpm db:seed
```

**5. Create your Studio login**

Type a password of at least 12 characters when the first command waits. It isn't shown on screen.

```bash
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD
ADMIN_EMAIL=you@example.com pnpm --filter @portfolio/api create-admin
unset ADMIN_PASSWORD
```

To reset the password, run these again with the same email.

**6. Start everything**

```bash
pnpm dev
```

| App     | Address                                                       |
| ------- | ------------------------------------------------------------- |
| Website | [localhost:4321](http://localhost:4321)                       |
| Studio  | [localhost:5173](http://localhost:5173)                       |
| API     | [localhost:4000/api/health](http://localhost:4000/api/health) |

## Environment variables

Every variable is described in the `.env.example` file of its app. **Never commit real values.**

**API** (`apps/api`)

| Variable                                                                 | Required  | Purpose                                                    |
| ------------------------------------------------------------------------ | --------- | ---------------------------------------------------------- |
| `DATABASE_URL`                                                           | Yes       | PostgreSQL connection string                               |
| `BETTER_AUTH_SECRET`                                                     | Yes       | Signs login cookies (32+ characters)                       |
| `BETTER_AUTH_URL`                                                        | Yes       | API address locally; the Studio's address in production    |
| `CORS_ORIGINS`                                                           | Yes       | Website and Studio addresses, separated by a comma         |
| `STORAGE_DRIVER`                                                         | No        | `local` (default) or `r2`                                  |
| `MEDIA_PUBLIC_BASE_URL`                                                  | With `r2` | Public address of uploaded files                           |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | With `r2` | Cloudflare R2 access                                       |
| `DEPLOY_HOOK_URL`                                                        | No        | Rebuilds the website; needed for **Publish changes**       |
| `IP_HASH_SALT`                                                           | No        | Hashes contact form IP addresses (16+ characters)          |
| `TRUST_PROXY`                                                            | No        | Proxies in front of the API: `0` locally, `1` on Render    |
| `PORT`, `LOG_LEVEL`                                                      | No        | Default to `4000` and `info`                               |
| `TEST_DATABASE_URL`                                                      | For tests | Separate database; **its tables are emptied by the tests** |

Leave out optional API variables you don't use. Most of them are rejected if they are present but empty.

**Website** (`apps/web`)

| Variable           | Purpose                                                        |
| ------------------ | -------------------------------------------------------------- |
| `PUBLIC_API_URL`   | API address. Without it, the site is built with sample content |
| `PUBLIC_SITE_URL`  | The website's own address                                      |
| `PUBLIC_ADMIN_URL` | Studio address, for the footer link                            |

**Studio** (`apps/admin`)

| Variable        | Purpose                                                                |
| --------------- | ---------------------------------------------------------------------- |
| `VITE_SITE_URL` | Website address, for the "View site" links                             |
| `API_ORIGIN`    | Production only: the API address that `/api` requests are forwarded to |
| `VITE_API_URL`  | Normally left unset, so the Studio calls `/api` on its own address     |

## Commands

Run these from the project root.

| Command                                     | What it does                                              |
| ------------------------------------------- | --------------------------------------------------------- |
| `pnpm dev`                                  | Start the website, Studio and API                         |
| `pnpm build`                                | Build everything for production                           |
| `pnpm lint`                                 | Check code style (ESLint and Prettier)                    |
| `pnpm lint:fix`                             | Fix code style problems                                   |
| `pnpm typecheck`                            | Check types                                               |
| `pnpm test`                                 | Run all tests                                             |
| `pnpm db:generate`                          | Create a migration after changing the database schema     |
| `pnpm db:migrate`                           | Apply migrations                                          |
| `pnpm db:seed`                              | Add the starting content to an empty database             |
| `pnpm db:seed --reset`                      | **Replace** all website content; keeps messages and media |
| `pnpm --filter @portfolio/api create-admin` | Create the Studio login, or reset its password            |

## Testing and CI

Tests use Vitest. The API tests need PostgreSQL running and `TEST_DATABASE_URL` set.

GitHub Actions runs linting, type checks, tests and a build on every pull request and every push to `main`.
It also reports known vulnerabilities in dependencies, which doesn't block a merge.

## Deployment

| Part     | Host             | Staging                   | Production                   |
| -------- | ---------------- | ------------------------- | ---------------------------- |
| Website  | Cloudflare Pages | `staging` branch          | `main` branch                |
| Studio   | Cloudflare Pages | `staging` branch          | `main` branch                |
| API      | Render           | `staging` branch          | `main` branch                |
| Database | Neon             | `staging` database branch | `production` database branch |
| Uploads  | Cloudflare R2    | Staging bucket            | Production bucket            |

Each environment has its own database, uploads, secrets and admin login, so content is never shared between
them. Database migrations run automatically whenever the API is deployed.

See [docs/DEPLOY.md](docs/DEPLOY.md) for the full setup.

## Release process

1. Create a feature branch from `staging`.
2. Open a pull request into `staging`, wait for CI, then **squash and merge**.
3. Test the change on staging.
4. Open a pull request from `staging` into `main` and merge it with a **merge commit**. This deploys to
   production.

For an urgent fix, branch from `main` and open a pull request into `main`. Afterwards, merge `main` back into
`staging`.

## Troubleshooting

| Problem                                      | Solution                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Edits don't appear on the local website      | Restart `pnpm dev`. The website loads content once, when it starts                                                        |
| Edits don't appear on the live website       | Click **Publish changes** and wait for the build. If sample content still shows, check `PUBLIC_API_URL`                   |
| "Missing or invalid environment variables"   | Correct the named variables, or remove optional ones that are empty                                                       |
| "This origin is not allowed"                 | Add the exact address to `CORS_ORIGINS`, without a trailing `/`                                                           |
| "The Studio is not connected to the API yet" | Set `API_ORIGIN` for that Cloudflare Pages environment, then start a new build                                            |
| Uploads fail in production                   | Check the bucket's CORS policy and the `R2_*` variables. `R2_ACCOUNT_ID` is the 32-character account ID, not an API token |

## More documentation

- [docs/DESIGN.md](docs/DESIGN.md): design, colours, type and copy
- [docs/PLAN.md](docs/PLAN.md): architecture, database tables and milestones
- [docs/DEPLOY.md](docs/DEPLOY.md): production setup and security headers

## License

No license has been granted. All rights reserved.
