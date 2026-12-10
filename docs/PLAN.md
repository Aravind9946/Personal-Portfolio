# PLAN.md: technical plan

Builds the design in [DESIGN.md](./DESIGN.md). Items marked **(decision)** depend on the open questions in
DESIGN.md §6. The default chosen here is noted, so work can start without blocking.

---

## 1. Architecture at a glance

```
                ┌───────────── apps/admin (React + Vite SPA) ─────────────┐
 Admin user ──▶ │ React Router · TanStack Query · RHF + zod · Better Auth  │──┐ cookie session
                └──────────────────────────────────────────────────────────┘  │ (same-site via /api proxy)
                                                                              ▼
                ┌───────────── apps/api (Express + TS) ───────────────────┐
                │ helmet · CORS allowlist · rate limits · zod validation   │──▶ PostgreSQL (Drizzle)
                │ Better Auth (/api/auth/*) · /api/public/* · /api/admin/* │──▶ R2 (signed PUT) / local disk
                │ POST /api/admin/publish ──▶ deploy hook                  │
                └──────────────────────────────────────────────────────────┘
                        ▲ build-time fetch                ▲ runtime: contact form POST
                ┌───────┴──── apps/web (Astro static + React islands) ─────┐
 Visitors ────▶ │ GSAP + ScrollTrigger · Lenis · SEO/OG · reduced-motion   │
                └──────────────────────────────────────────────────────────┘
```

**Publishing model (decision, Q14). Default: static site + "Publish changes".**
`apps/web` is built with Astro `output: 'static'`. At build time it fetches the whole published content
bundle from `GET /api/public/content`. Admin saves write to Postgres immediately; **Publish changes** calls
the hosting **deploy hook** so the site rebuilds (~1 min), and the run is recorded in `publish_history`
(this backs the "Last published" stat). Why this default:

- Best Lighthouse/SEO scores; the site keeps working even when the API is asleep (Render/Railway free tiers sleep).
- It matches the dashboard's "Publish changes" + "Last published" UI.
- Only the contact form calls the API at runtime.

The alternative (every save live instantly) is Astro `output: 'server'` with CDN caching. That's a small switch
later (same data loaders), but it couples site uptime to the API.

**Persona routing (decision, Q9). Default:** two static pages, `/` (Developer) and `/creator` (Creator). They share
one layout and are linked by the persona toggle using Astro's `<ClientRouter />` view transitions, so the switch
feels instant and keeps the scroll position. Each persona gets its own URL, title and OG image. The theme is a
separate client preference (`data-theme` on `<html>`, stored in `localStorage`, set by an inline script before
first paint to avoid a flash).

---

## 2. Folder structure

```
/
├─ apps/
│  ├─ web/                         # Astro public site
│  │  ├─ astro.config.mjs          # react(), sitemap(), tailwind v4 vite plugin
│  │  ├─ public/                   # favicons, robots.txt, fonts fallback
│  │  └─ src/
│  │     ├─ layouts/BaseLayout.astro       # <head> SEO/OG, theme bootstrap script, Nav, Footer
│  │     ├─ pages/index.astro              # Developer persona
│  │     ├─ pages/creator.astro            # Creator persona
│  │     ├─ pages/404.astro
│  │     ├─ sections/                      # Hero, About, Experience, Journey, Work, Skills, Toolkit, Contact (.astro)
│  │     ├─ islands/                       # React: PersonaToggle, ThemeToggle, RotatingRole, Terminal,
│  │     │                                 #   ExperienceAccordion, SkillTabs, PassionPicker, NowSinging,
│  │     │                                 #   WorkGallery, VideoLightbox, CompareSlider, ContactForm, MobileMenu
│  │     ├─ motion/                        # gsap setup, lenis, reveal, horizon, timeline, marquee, cursorHalo,
│  │     │                                 #   countUp, navProgress; all behind gsap.matchMedia()
│  │     ├─ lib/api.ts                     # build-time fetch + zod parse (packages/shared)
│  │     ├─ lib/seo.ts
│  │     └─ styles/global.css              # @import tokens + tailwind; base styles
│  ├─ admin/                       # React + Vite SPA
│  │  ├─ vite.config.ts            # dev proxy /api -> http://localhost:4000
│  │  └─ src/
│  │     ├─ main.tsx, router.tsx   # React Router (data routers), auth guard loader
│  │     ├─ lib/auth-client.ts     # better-auth/react client
│  │     ├─ lib/api.ts             # fetch wrapper (credentials: 'include'), error mapping
│  │     ├─ lib/queries/*.ts       # TanStack Query hooks per resource
│  │     ├─ components/ui/*        # Button, Input, Textarea, Checkbox, Chip, Tag, Badge, Card, Table,
│  │     │                         #   Tabs/Segmented, Modal, Toast, DropZone, Skeleton, EmptyState
│  │     ├─ components/layout/*    # Sidebar, TopBar, AdminShell
│  │     └─ routes/                # sign-in, overview, profile, about, experience, skills, projects,
│  │                               #   creative, media, messages, settings
│  └─ api/                         # Express API
│     ├─ drizzle.config.ts
│     ├─ drizzle/                  # generated SQL migrations (committed)
│     └─ src/
│        ├─ index.ts               # boot
│        ├─ app.ts                 # express app factory (used by tests)
│        ├─ env.ts                 # zod-validated process.env (names only, never logged)
│        ├─ db/schema/*.ts         # drizzle tables
│        ├─ db/client.ts, db/seed.ts
│        ├─ auth.ts                # betterAuth({ drizzleAdapter, emailAndPassword: { disableSignUp: true } })
│        ├─ middleware/            # requireAdmin, validate(zod), rateLimiters, errorHandler, notFound
│        ├─ modules/<resource>/    # router.ts, service.ts, *.test.ts, one per table group (my-profile,
│        │                         #   hero-section, section-texts, work-experience, skills, dev-projects,
│        │                         #   creative-works, uploaded-files, contact-form-messages, website-settings,
│        │                         #   publish, public)
│        ├─ storage/               # StorageDriver interface, r2.ts, local.ts, sniff.ts (magic bytes)
│        └─ scripts/create-admin.ts
├─ packages/
│  ├─ shared/                      # zod schemas + inferred TS types, enums, constants (limits, mime lists)
│  ├─ tokens/                      # tokens.css (CSS variables per theme/persona) + tailwind theme.css
│  └─ config/                      # tsconfig bases, eslint flat config, prettier config
├─ docs/  DESIGN.md · PLAN.md
├─ design/                         # source PDFs (read-only)
├─ .github/workflows/ci.yml
├─ docker-compose.yml              # postgres:16 (+ optional minio later)
├─ .env.example (per app)          # variable NAMES only
├─ pnpm-workspace.yaml · package.json · CLAUDE.md
```

Why I added two small packages: `tokens` lets web and admin share one CSS-variable source without pulling zod
into CSS tooling, and `config` keeps tsconfig/eslint consistent across the workspace.

---

## 3. Styling: tokens → CSS variables → Tailwind

**Recommendation: Tailwind CSS v4** (CSS-first `@theme`). The tokens live as CSS variables, Tailwind utilities
map onto those variables, and theme/persona switching is just changing attributes on `<html>`. No JS theme
config, and the same file works in Astro and Vite.

```css
/* packages/tokens/tokens.css */
:root,
[data-theme='dark'] {
  --bg: #050816;
  --bg-sunken: #060b1f;
  --surface: #0a1028;
  --surface-orbit: #0e1433;
  --surface-2: #121a41;
  --surface-3: #16215b;
  --selected: #1d275f;
  --border: #1c2142;
  --border-strong: #284087;
  --border-accent: #3f6ad4;
  --text: #e8edff;
  --text-muted: #a0a6c8;
  --text-subtle: #8e93b3;
  --placeholder: #696c72;
  --success: #3fdb97;
  --danger: #ff6b6b;
  --ember: #f4b36a;
  /* persona accent (developer default) */
  --accent: #4f7cff;
  --accent-text: #9db4ff;
  --accent-grad-from: #a6b9ff;
  --accent-grad-to: #829eff;
  --btn-primary-bg: linear-gradient(180deg, #e2e8ff, #b9c8ff);
  --btn-primary-fg: #141b2f;
}
[data-theme='light'] {
  --bg: #f6f7fc;
  --bg-sunken: #f6f7fc;
  --surface: #ffffff;
  --surface-2: #eef2fb;
  --border: #e5e8f1;
  --text: #0a0f22;
  --text-muted: #5a5e79;
  --text-subtle: #6b6f86;
  --placeholder: #818284;
  --success: #41dc99;
  --danger: #d93a3a;
  --ember: #c2701e;
  --accent: #3455e0;
  --accent-text: #3e51af;
  --accent-tint: #eaf0ff;
  --btn-primary-bg: #3455e0;
  --btn-primary-fg: #ffffff;
}
[data-persona='creator'][data-theme='light'] {
  --accent: #6e3fd6;
  --accent-text: #6e3fd6;
  --accent-tint: #f1edfe;
  --accent-border: #8769ec;
  --accent-grad-from: #6f3fd5;
  --accent-grad-to: #a14bd7;
  --ink-deep: #1b0f3d;
  --btn-primary-bg: #0a0f23;
  --btn-primary-fg: #f9fafb;
}
[data-persona='creator'][data-theme='dark'] {
  /* est., pending Q2 */
  --accent: #8b6cff;
  --accent-text: #b9a6ff;
  --accent-grad-from: #b9a6ff;
  --accent-grad-to: #9c7bff;
}
/* + radius, spacing, shadow, font tokens from DESIGN.md §1.4–1.5 */
```

```css
/* packages/tokens/theme.css (imported after tailwindcss) */
@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-border: var(--border);
  --color-text: var(--text);
  --color-muted: var(--text-muted);
  --color-subtle: var(--text-subtle);
  --color-accent: var(--accent);
  --color-accent-text: var(--accent-text);
  --font-display: 'Manrope Variable', system-ui, sans-serif;
  --font-sans: 'Inter Variable', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono Variable', ui-monospace, monospace;
  --radius-sm: 10px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 32px;
  --breakpoint-sm: 40rem;
  --breakpoint-md: 48rem;
  --breakpoint-lg: 64rem;
  --breakpoint-xl: 80rem;
}
```

Type scale is implemented as component classes (`.t-display`, `.t-h2`, `.t-eyebrow`, …) using `clamp()`
between the mobile and desktop values (e.g. display `clamp(2.625rem, 1.6rem + 4.4vw, 5rem)`).
Fonts are self-hosted with `@fontsource-variable/{manrope,inter,jetbrains-mono}`.

---

## 4. Database schema (PostgreSQL + Drizzle)

### 4.1 Naming rules

Table and column names are plain English, so anyone looking at the database (psql, Drizzle Studio, Neon
console) can tell what is stored where without reading code.

- **Tables:** plural, lowercase words joined by `_`, named after **what they hold on the website**
  (`work_experience`, `contact_form_messages`, `uploaded_files`). No abbreviations or design jargon
  (no "persona", "eyebrow", "CTA", "OG", "meta", "kind", "slug").
- **Columns:** say what the value is, with its subject: `company_name` not `organisation`,
  `sender_email` not `email`, `file_size_bytes` not `size`.
- **Units in the name** when there is one: `_bytes`, `_px`, `_seconds`.
- **Yes/no columns** start with `is_` or `show_` (`is_current_job`, `show_open_to_work_badge`).
- **Links to another table** end with `_id` and name the thing they point to (`profile_photo_id → uploaded_files`).
- **Dates/times:** `_date` for a calendar date, `_at` for a timestamp (`received_at`, `published_at`).
- **The two sides of the site** are called **`view`** with values `'developer'` / `'creator'` (the design
  itself calls them "Developer view" and "Creator view").
- In TypeScript, Drizzle exposes the same names in camelCase (`company_name` → `companyName`).

Columns on every table unless noted: `id` (uuid, primary key), `created_at`, `updated_at` (timestamptz).
Lists that the admin can reorder also have `display_order` (int, lower = shown first).

**Status values used in several tables** (Postgres enums):

| Enum             | Values                 | Meaning                                                   |
| ---------------- | ---------------------- | --------------------------------------------------------- |
| `view_type`      | `developer`, `creator` | Which side of the site a row belongs to                   |
| `publish_status` | `draft`, `live`        | `draft` = saved but hidden on the website; `live` = shown |

### 4.2 Admin login tables (Better Auth)

Better Auth lets us rename its tables and columns (`modelName` / `fields` options), so they follow the same
rules. One admin row only; sign-up is disabled, and the admin is created by `pnpm --filter api create-admin`
(reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from env).

| Table                | Default Better Auth name | What it holds                                                                      |
| -------------------- | ------------------------ | ---------------------------------------------------------------------------------- |
| `admin_users`        | `user`                   | The admin's name, email, email-verified flag, profile picture                      |
| `login_sessions`     | `session`                | One row per signed-in browser: session token, expires_at, ip address, browser      |
| `login_passwords`    | `account`                | The hashed password linked to the admin user (Better Auth stores credentials here) |
| `verification_codes` | `verification`           | Short-lived tokens for password reset (only used if Q15 adds email)                |

### 4.3 Website content tables

#### `website_settings` (always exactly one row): global settings and SEO

| Column                  | Type                           | What it stores                                                  |
| ----------------------- | ------------------------------ | --------------------------------------------------------------- |
| website_title           | text                           | Browser tab / search result title                               |
| seo_description         | text                           | Description shown in Google results                             |
| share_image_id          | uuid → uploaded_files          | Image shown when the link is shared on WhatsApp, LinkedIn, etc. |
| default_theme           | text (`dark`/`light`/`system`) | Theme a first-time visitor sees                                 |
| default_view            | view_type                      | Which side opens at `/`                                         |
| contact_email           | text                           | The `[YOUR EMAIL]` shown in the Contact section                 |
| footer_text             | text                           | "Built with care (and a little AI)"                             |
| show_open_to_work_badge | boolean                        | The "Open to developer roles" toggle                            |
| open_to_work_badge_text | text                           | Badge wording, e.g. "Open to developer roles"                   |
| visible_sections        | jsonb                          | Which sections are switched on/off                              |

#### `social_media_links`: buttons in the Contact section

| Column             | Type                                                         | What it stores                        |
| ------------------ | ------------------------------------------------------------ | ------------------------------------- |
| platform_name      | enum (`github`, `linkedin`, `youtube`, `instagram`, `other`) | Which site                            |
| button_text        | text                                                         | "Instagram"                           |
| mobile_button_text | text                                                         | Shorter text for phones, e.g. "Insta" |
| link_url           | text                                                         | Full profile URL                      |
| display_order      | int                                                          |                                       |

#### `my_profile` (always exactly one row): details shared by both views

| Column           | Type                  | What it stores                     |
| ---------------- | --------------------- | ---------------------------------- |
| full_name        | text                  | "Aravind"                          |
| greeting_text    | text                  | "Hi, I'm Aravind."                 |
| profile_photo_id | uuid → uploaded_files | Round photo at the top of the hero |

#### `hero_section` (one row per view): top of the page

| Column               | Type                  | What it stores                                             |
| -------------------- | --------------------- | ---------------------------------------------------------- |
| view                 | view_type (unique)    | developer / creator                                        |
| headline_text        | text                  | Second hero line: "I build with code." / "I tell stories." |
| intro_paragraph      | text                  | Paragraph under "Right now:"                               |
| main_button_text     | text                  | "Explore my dev work"                                      |
| second_button_text   | text                  | "Let's connect"                                            |
| seo_page_title       | text                  | Title for this page (`/` or `/creator`)                    |
| seo_page_description | text                  | Search description for this page                           |
| share_image_id       | uuid → uploaded_files | Share image for this page                                  |

#### `hero_rotating_words`: the changing word after "Right now:"

| Column        | Type      | What it stores                   |
| ------------- | --------- | -------------------------------- |
| view          | view_type |                                  |
| word_text     | text      | "Node.js developer", "Singer", … |
| display_order | int       |                                  |

#### `hero_numbers`: the 4 number boxes in the hero ("2.8yrs Professional experience")

| Column              | Type                                                                             | What it stores                                                  |
| ------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| view                | view_type                                                                        |                                                                 |
| number_value        | text                                                                             | "2.8", "15", "[N]"                                              |
| number_suffix       | text                                                                             | "yrs", "+" (shown in accent colour)                             |
| label_text          | text                                                                             | "Professional experience"                                       |
| auto_calculate_from | enum, nullable (`years_of_experience`, `number_of_skills`, `number_of_projects`) | If set, the number is calculated automatically instead of typed |
| display_order       | int                                                                              |                                                                 |

#### `section_texts`: small heading, big heading and paragraphs of each section

| Column        | Type                                                                               | What it stores                                       |
| ------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------- |
| view          | view_type                                                                          |                                                      |
| section_name  | enum (`about`, `experience`, `skills`, `selected_work`, `before_after`, `contact`) | Which section                                        |
| small_heading | text                                                                               | The small caps label, e.g. "ABOUT THE DEVELOPER"     |
| main_heading  | text                                                                               | e.g. "Developer by profession. Curious by nature."   |
| paragraphs    | text[]                                                                             | Body paragraphs, in order                            |
| extra_details | jsonb                                                                              | Rare extras (e.g. message placeholder text per side) |

#### `about_terminal_commands`: the terminal box in the Developer "About"

| Column         | Type    | What it stores                        |
| -------------- | ------- | ------------------------------------- |
| command_text   | text    | "whoami", "cat experience"            |
| output_lines   | text[]  | Lines printed after the command       |
| is_shown_first | boolean | The command shown when the page loads |
| display_order  | int     |                                       |

#### `creator_links`: YouTube channel / blog cards in the Creator "About"

| Column        | Type                                      | What it stores                   |
| ------------- | ----------------------------------------- | -------------------------------- |
| link_type     | enum (`youtube_channel`, `blog`, `other`) | Sets the icon                    |
| title         | text                                      | `[CHANNEL NAME]`                 |
| subtitle      | text                                      | "YouTube · science in Malayalam" |
| link_url      | text                                      |                                  |
| display_order | int                                       |                                  |

#### `creator_passions`: the "Tap a passion" chips

| Column         | Type    | What it stores                                               |
| -------------- | ------- | ------------------------------------------------------------ |
| passion_name   | text    | "Singing"                                                    |
| description    | text    | "Many songs sung and shared on social media; music is home." |
| is_shown_first | boolean | Selected when the page loads                                 |
| display_order  | int     |                                                              |

#### `work_experience`: Developer timeline and Creator journey

| Column             | Type           | What it stores                                                                        |
| ------------------ | -------------- | ------------------------------------------------------------------------------------- |
| view               | view_type      | Developer "Where I've been building" or Creator "From festival stages to brand films" |
| job_title          | text           | "Software Developer", "Freelance creator for brands"                                  |
| company_name       | text           | "RealSoft" (empty for creator entries)                                                |
| company_note       | text           | "Formerly Coral Business Solution"                                                    |
| extra_info         | text           | "ERP software", "Node.js · AI integrations · DevOps"                                  |
| short_description  | text           | One-line description (creator cards)                                                  |
| badge_text         | text           | "Freelance", "Now", "Where it began"                                                  |
| start_date         | date, nullable | Used to show "[START MONTH YEAR] — Present" and calculate "2.8 yrs"                   |
| end_date           | date, nullable | Empty while current                                                                   |
| is_current_job     | boolean        | Shows "Present" / "Ongoing"                                                           |
| is_open_by_default | boolean        | Card starts expanded                                                                  |
| publish_status     | publish_status | Admin "Live" column                                                                   |
| display_order      | int            |                                                                                       |

#### `work_experience_highlights`: the small boxes inside an experience card ("Front end", "SQL functions behind APIs")

| Column             | Type                                     | What it stores                                                 |
| ------------------ | ---------------------------------------- | -------------------------------------------------------------- |
| work_experience_id | uuid → work_experience (deleted with it) | Which job it belongs to                                        |
| title              | text                                     | "Front end"                                                    |
| description        | text                                     | "ERP screens and modules in HTML, CSS, JavaScript and jQuery." |
| display_order      | int                                      |                                                                |

#### `skill_groups`: tabs under the skills section ("Backend", "AI video & image")

| Column        | Type      | What it stores                  |
| ------------- | --------- | ------------------------------- |
| view          | view_type |                                 |
| group_name    | text      | "Backend"                       |
| intro_text    | text      | "Where I want to go deepest: …" |
| display_order | int       |                                 |

#### `skills`: every skill/tool chip and card

| Column         | Type                              | What it stores                                                     |
| -------------- | --------------------------------- | ------------------------------------------------------------------ |
| view           | view_type                         |                                                                    |
| skill_name     | text                              | "Node.js", "Higgsfield"                                            |
| description    | text                              | Text on the card ("My main focus for personal projects and APIs.") |
| skill_group_id | uuid → skill_groups, nullable     | Which tab it appears under                                         |
| scrolling_row  | smallint, nullable (1 or 2)       | Which moving row it appears in; empty = not in the moving rows     |
| show_as_card   | boolean                           | Shown as a card inside its tab                                     |
| chip_colour    | enum (`normal`, `tinted`, `warm`) | Chip style (tinted = violet tool chips, warm = Ember)              |
| display_order  | int                               |                                                                    |

#### `dev_projects`: Developer projects (Projects section, Q5: added in M16)

| Column            | Type                  | What it stores                                  |
| ----------------- | --------------------- | ----------------------------------------------- |
| project_title     | text                  |                                                 |
| url_name          | text, unique          | Used in the page address, e.g. `my-api-project` |
| short_summary     | text                  |                                                 |
| full_details      | text                  |                                                 |
| technologies_used | text[]                | "Node.js", "PostgreSQL"                         |
| source_code_url   | text                  | GitHub link                                     |
| live_demo_url     | text                  |                                                 |
| cover_image_id    | uuid → uploaded_files |                                                 |
| is_featured       | boolean               |                                                 |
| publish_status    | publish_status        |                                                 |
| display_order     | int                   |                                                 |

#### `creative_works`: "Made to be watched" gallery (and the "Now singing" song)

| Column                                            | Type                                                 | What it stores                                                                      |
| ------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| work_type                                         | enum (`ad`, `reel`, `short_film`, `ai_film`, `song`) | Badge on the card; filter: ad→Ads, reel→Reels, short_film/ai_film→Films, song→Music |
| title                                             | text                                                 | `[BRAND] product video`                                                             |
| credits_text                                      | text                                                 | "Freelance · concept, shoot, edit"                                                  |
| video_file_id                                     | uuid → uploaded_files                                | Uploaded video                                                                      |
| thumbnail_image_id                                | uuid → uploaded_files                                | Poster image                                                                        |
| audio_file_id                                     | uuid → uploaded_files                                | Song audio                                                                          |
| external_video_url                                | text                                                 | YouTube / Instagram link instead of an upload                                       |
| placeholder_colour_start / placeholder_colour_end | text (hex)                                           | Gradient shown when there is no thumbnail                                           |
| is_now_singing                                    | boolean                                              | Shown in the "Now singing" card                                                     |
| publish_status                                    | publish_status                                       |                                                                                     |
| display_order                                     | int                                                  |                                                                                     |

#### `before_after_showcase` (always exactly one row): the "Drag to compare" card

| Column                           | Type                  | What it stores                       |
| -------------------------------- | --------------------- | ------------------------------------ |
| small_heading                    | text                  | "Drag to compare"                    |
| main_heading                     | text                  | "Real footage → cinematic AI + VFX"  |
| description                      | text                  |                                      |
| before_image_id / after_image_id | uuid → uploaded_files | The two images                       |
| before_caption / after_caption   | text                  | "[RAW FOOTAGE]" / "[AI + VFX FINAL]" |

#### `uploaded_files`: the media library

| Column               | Type                                    | What it stores                                               |
| -------------------- | --------------------------------------- | ------------------------------------------------------------ |
| file_type            | enum (`image`, `video`, `audio`)        |                                                              |
| stored_in            | enum (`cloudflare_r2`, `local_disk`)    | Where the file lives                                         |
| storage_path         | text, unique                            | Path/key inside the storage, e.g. `media/2026/12/<uuid>.jpg` |
| original_file_name   | text                                    | "portrait-hero.jpg"                                          |
| file_format          | text                                    | MIME type, e.g. `image/jpeg`                                 |
| file_size_bytes      | bigint                                  |                                                              |
| width_px / height_px | int, nullable                           | Images and videos                                            |
| duration_seconds     | numeric, nullable                       | Videos and audio                                             |
| alt_text             | text                                    | Description for screen readers                               |
| upload_status        | enum (`uploading`, `ready`, `rejected`) | `rejected` = failed the file-type/size check                 |

#### `contact_form_messages`: messages from the Contact form (admin "Messages")

| Column             | Type                                                                             | What it stores                                                          |
| ------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| sender_name        | text                                                                             |                                                                         |
| sender_email       | text                                                                             |                                                                         |
| reason_for_contact | enum (`job_opportunity`, `freelance_project`, `collaboration`, `just_saying_hi`) | Question 1 on the form                                                  |
| interested_in      | view_type                                                                        | Question 2: "Development / Tech" or "Creative / Media"                  |
| message_text       | text                                                                             |                                                                         |
| read_status        | enum (`new`, `read`, `archived`)                                                 |                                                                         |
| sender_ip_hash     | text                                                                             | Scrambled IP (salted hash) for spam limits; the real IP is never stored |
| sender_browser     | text                                                                             | Browser user-agent                                                      |
| received_at        | timestamptz                                                                      |                                                                         |

#### `publish_history`: each click on "Publish changes"

| Column                   | Type                                    | What it stores                                                 |
| ------------------------ | --------------------------------------- | -------------------------------------------------------------- |
| published_by_id          | uuid → admin_users                      |                                                                |
| publish_status           | enum (`started`, `succeeded`, `failed`) |                                                                |
| hosting_build_id         | text                                    | Build/deploy id returned by the host                           |
| started_at / finished_at | timestamptz                             | "Last published" on the Overview uses the latest succeeded row |

### 4.4 Relations

- `work_experience` 1 → many `work_experience_highlights` (highlights are deleted with their job).
- `skill_groups` 1 → many `skills`.
- `uploaded_files` is used by `my_profile`, `hero_section`, `website_settings`, `dev_projects`, `creative_works`
  and `before_after_showcase` (`on delete set null`). The delete-file endpoint refuses while a file is still
  in use and returns the list of places using it.
- `publish_history.published_by_id` → `admin_users`.

Seed (`db/seed.ts`): all copy from DESIGN.md §3 exactly, with placeholders kept (`[N]`, `[BRAND]`, …).

---

## 5. API routes

Base `/api`. JSON only. Every body/query/param is parsed with a zod schema from `packages/shared`.
Errors use one shape: `{ error: { code: string, message: string, fields?: Record<string,string[]> } }`.

### Public (no auth)

| Method | Path              | Request                                                                                                             | Response                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------ | ----------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`         | —                                                                                                                   | `{ ok: true, db: "up" }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| GET    | `/public/content` | —                                                                                                                   | `PublicContent`: `{ websiteSettings, socialMediaLinks, myProfile, views: { developer: ViewContent, creator: ViewContent }, uploadedFiles: Record<id,{url,altText,widthPx,heightPx,fileType}> }`. `ViewContent = { heroSection:{headlineText,introParagraph,mainButtonText,secondButtonText,rotatingWords[],heroNumbers[]}, sectionTexts: Record<sectionName,SectionText>, workExperience[] (with highlights), skills:{scrollingRow1[],scrollingRow2[], skillGroups:[{groupName,introText,skills[]}]}, devProjects[], creativeWorks[], beforeAfterShowcase?, aboutTerminalCommands[], creatorLinks[], creatorPassions[] }`. Only rows with `publish_status = 'live'`; cached `Cache-Control: public, max-age=60`. |
| POST   | `/public/contact` | `{ senderName (1–80), senderEmail, reasonForContact, interestedIn, messageText (10–4000), website: "" (honeypot) }` | `201 { ok: true }` · `400` validation · `429` rate-limited                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

### Auth (Better Auth handler mounted at `/api/auth/*`)

`POST /auth/sign-in/email { email, password, rememberMe }`, `POST /auth/sign-out`, `GET /auth/get-session`,
`POST /auth/change-password`, (`/auth/forget-password` + `/auth/reset-password` only if an email provider is added, Q15).
`/auth/sign-up/*` is disabled.

### Admin (`requireAdmin`: valid session, else `401`)

Route names follow the table names, and request/response fields are the table columns in camelCase, so
a field in the admin form, the API body and the database column always share one name
(e.g. form field `companyName` → API `companyName` → column `work_experience.company_name`).

| Resource (table)                                                                                     | Routes                                                                                                                                                                                                                                                                                                                                                                                       | Body / response                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview (counts from several tables)                                                                | `GET /admin/overview`                                                                                                                                                                                                                                                                                                                                                                        | `{ numberOfSkills, numberOfFiles, newMessages, lastPublishedAt }`                                                                                                                                                         |
| Website settings (`website_settings`)                                                                | `GET/PUT /admin/website-settings`                                                                                                                                                                                                                                                                                                                                                            | `{ websiteTitle, seoDescription, shareImageId, defaultTheme, defaultView, contactEmail, footerText, showOpenToWorkBadge, openToWorkBadgeText, visibleSections }`                                                          |
| Social links (`social_media_links`)                                                                  | `GET /admin/social-media-links`, `PUT` (replace whole list)                                                                                                                                                                                                                                                                                                                                  | `{ platformName, buttonText, mobileButtonText, linkUrl }[]`                                                                                                                                                               |
| My profile (`my_profile`)                                                                            | `GET/PUT /admin/my-profile`                                                                                                                                                                                                                                                                                                                                                                  | `{ fullName, greetingText, profilePhotoId \| null }`                                                                                                                                                                      |
| Hero section (`hero_section`, `hero_rotating_words`, `hero_numbers`)                                 | `GET/PUT /admin/hero-section/:view`                                                                                                                                                                                                                                                                                                                                                          | `{ headlineText, introParagraph, mainButtonText, secondButtonText, seoPageTitle, seoPageDescription, shareImageId, rotatingWords: string[], heroNumbers: { numberValue, numberSuffix, labelText, autoCalculateFrom }[] }` |
| Section texts (`section_texts`)                                                                      | `GET /admin/section-texts?view=`, `PUT /admin/section-texts/:view/:sectionName`                                                                                                                                                                                                                                                                                                              | `{ smallHeading, mainHeading, paragraphs: string[], extraDetails? }`                                                                                                                                                      |
| Terminal / creator links / passions (`about_terminal_commands`, `creator_links`, `creator_passions`) | `GET`, `POST`, `PATCH /:id`, `DELETE /:id`, `PUT /reorder` under `/admin/about-terminal-commands`, `/admin/creator-links`, `/admin/creator-passions`                                                                                                                                                                                                                                         | the table's columns in camelCase                                                                                                                                                                                          |
| Work experience (`work_experience`, `work_experience_highlights`)                                    | `GET /admin/work-experience?view=`, `POST`, `GET/PATCH/DELETE /:id`, `PUT /reorder { ids[] }`                                                                                                                                                                                                                                                                                                | `{ view, jobTitle, companyName, companyNote, extraInfo, shortDescription, badgeText, startDate, endDate, isCurrentJob, isOpenByDefault, publishStatus, highlights: { title, description }[] }`                            |
| Skill groups (`skill_groups`)                                                                        | `GET /admin/skill-groups?view=`, `POST`, `PATCH/DELETE /:id`, `PUT /reorder`                                                                                                                                                                                                                                                                                                                 | `{ view, groupName, introText }`                                                                                                                                                                                          |
| Skills (`skills`)                                                                                    | `GET /admin/skills?view=`, `POST`, `PATCH/DELETE /:id`, `PUT /reorder`                                                                                                                                                                                                                                                                                                                       | `{ view, skillName, description, skillGroupId, scrollingRow, showAsCard, chipColour }`; quick-add on Overview sends `{ view, skillName }`                                                                                 |
| Dev projects (`dev_projects`)                                                                        | CRUD + reorder under `/admin/dev-projects`                                                                                                                                                                                                                                                                                                                                                   | the table's columns in camelCase                                                                                                                                                                                          |
| Creative works (`creative_works`, `before_after_showcase`)                                           | CRUD + reorder under `/admin/creative-works`; `GET/PUT /admin/before-after-showcase`                                                                                                                                                                                                                                                                                                         | the table's columns in camelCase                                                                                                                                                                                          |
| Uploaded files (`uploaded_files`)                                                                    | `GET /admin/uploaded-files?fileType=&search=&cursor=`; `POST /admin/uploaded-files { originalFileName, fileFormat, fileSizeBytes }` → `{ fileId, uploadUrl, method:"PUT", headers }` (R2 signed PUT, or local `PUT /admin/uploaded-files/:id/content`); `POST /admin/uploaded-files/:id/finish` → checks → file row; `PATCH /:id { altText }`; `DELETE /:id` (409 + list of places using it) | see §7                                                                                                                                                                                                                    |
| Messages (`contact_form_messages`)                                                                   | `GET /admin/contact-form-messages?readStatus=&cursor=`, `GET /:id`, `PATCH /:id { readStatus }`, `DELETE /:id`                                                                                                                                                                                                                                                                               | the table's columns in camelCase                                                                                                                                                                                          |
| Publish (`publish_history`)                                                                          | `POST /admin/publish` → `202 { publishId }`; `GET /admin/publish/latest`                                                                                                                                                                                                                                                                                                                     | calls `DEPLOY_HOOK_URL`                                                                                                                                                                                                   |

Pagination: cursor-based (`?cursor=&limit=` ≤ 50) → `{ items, nextCursor }`.

---

## 6. How admin edits map to the public site

| Admin screen / field                              | Saved in (table.column)                                                    | Public location                                                                                                  |
| ------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Overview › Profile & hero › Photo                 | `my_profile.profile_photo_id`                                              | Hero photo circle (both views); share-image fallback                                                             |
| Overview › Greeting                               | `my_profile.greeting_text`                                                 | Hero line 1 "Hi, I'm Aravind."                                                                                   |
| Profile & hero › Headline (per view)              | `hero_section.headline_text`                                               | Hero line 2 ("I build with code." / "I tell stories."), last word(s) in gradient                                 |
| Profile & hero › Rotating words                   | `hero_rotating_words.word_text`                                            | "Right now:" ticker                                                                                              |
| Profile & hero › Intro, button texts              | `hero_section.intro_paragraph`, `.main_button_text`, `.second_button_text` | Hero paragraph + buttons                                                                                         |
| Profile & hero › Numbers                          | `hero_numbers.*`                                                           | Hero number boxes (auto values: years from the current job's `start_date`, number of skills, number of projects) |
| Overview › "Open to developer roles" toggle       | `website_settings.show_open_to_work_badge`, `.open_to_work_badge_text`     | Pill above the greeting in the Developer hero (Q8)                                                               |
| About › headings and paragraphs                   | `section_texts` (`section_name = 'about'`)                                 | About small heading / big heading / paragraphs                                                                   |
| About › Terminal commands                         | `about_terminal_commands.*`                                                | Terminal widget chips + outputs                                                                                  |
| About › Channel/blog cards, Passions, Now singing | `creator_links.*`, `creator_passions.*`, `creative_works.is_now_singing`   | Creator About link cards, "Tap a passion", "Now singing"                                                         |
| Experience (developer)                            | `work_experience` (`view = 'developer'`) + `work_experience_highlights`    | Dev "Where I've been building" timeline; "2.8 yrs" in the admin table is calculated from `start_date`            |
| Experience (creator)                              | `work_experience` (`view = 'creator'`)                                     | Creator "From festival stages to brand films" journey                                                            |
| Skills (developer) / tags on Overview             | `skills`, `skill_groups` (`view = 'developer'`)                            | Moving chip rows + Skills tabs/cards; "Skills listed" number                                                     |
| Skills (creator)                                  | `skills`, `skill_groups` (`view = 'creator'`)                              | Creative toolkit chip rows + tabs                                                                                |
| Projects                                          | `dev_projects.*`                                                           | Developer Projects section (Q5) + "[N]+ Node.js projects" number                                                 |
| Creative & media › Works                          | `creative_works.*`                                                         | "Made to be watched" gallery and filters                                                                         |
| Creative & media › Compare                        | `before_after_showcase.*`                                                  | Before/after card                                                                                                |
| Media library                                     | `uploaded_files.*`                                                         | Source of every image/video/audio above                                                                          |
| Settings › SEO, socials, contact email            | `website_settings.*`, `social_media_links.*`                               | `<head>` title/description/share image, Contact social buttons, `[YOUR EMAIL]`, footer                           |
| Messages                                          | `contact_form_messages.*`                                                  | Receives Contact form submissions                                                                                |
| Publish changes                                   | `publish_history.*`                                                        | Rebuilds `apps/web`; updates "Last published"                                                                    |

---

## 7. Media uploads

- **Driver interface** `StorageDriver { createUpload(key, mime, size): {url, headers}; head(key); readRange(key, 0, 4100); delete(key); publicUrl(key) }`.
- **R2 (prod):** `@aws-sdk/client-s3` + `s3-request-presigner`, endpoint `https://<account>.r2.cloudflarestorage.com`.
  Presigned **PUT** (5 min expiry) with `ContentType` and `ContentLength` signed, so the client can't swap the type or size.
  Public delivery through an R2 custom domain (`MEDIA_PUBLIC_BASE_URL`).
- **Local (dev):** `STORAGE_DRIVER=local` → upload URL points to `PUT /api/admin/media/:id/blob` (auth-protected,
  streamed to `apps/api/uploads/` with a hard byte limit); files served from `/media/*` with `X-Content-Type-Options: nosniff`.
- **Server-side validation:**
  1. On `POST /uploads`: zod-check the declared mime against an allowlist and size against per-kind limits.
  2. On `/complete`: `HEAD` the object (size matches the declared size and the limit), read the first bytes and **sniff magic bytes** (`file-type`) so the real type matches the declared one, read image dimensions (`image-size`); on any mismatch delete the object, set `uploaded_files.upload_status = 'rejected'`, return `422`.
- **Allowlist / limits** (in `packages/shared`): images `jpeg, png, webp, avif` ≤ 10 MB; video `mp4, webm` ≤ 200 MB; audio `mpeg, mp4(m4a), wav` ≤ 25 MB. **No SVG** (XSS risk).
- Keys: `media/{yyyy}/{mm}/{uuid}.{ext}`; original filename stored only as metadata (sanitised).

---

## 8. Public site implementation notes

- **Data:** `lib/api.ts` fetches `/public/content` at build and parses it with the shared zod schema (a build fails loudly on schema drift). In dev, Astro's dev server fetches the local API.
- **Islands** hydrate with `client:visible` (most) or `client:idle` (toggles); everything else is static HTML.
- **Motion:** one `motion/init.ts` registers ScrollTrigger and sets up Lenis (`lenis.on('scroll', ScrollTrigger.update)`, GSAP ticker drives `lenis.raf`). All effects run inside `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)`; the reduce branch applies the simple fades from DESIGN.md §3.9, and Lenis isn't started. Effects are cleaned up on `astro:before-swap`.
- **SEO:** per-page `<title>`, description, canonical, Open Graph + Twitter cards (image from persona OG, else profile photo), JSON-LD `Person`, `@astrojs/sitemap`, `robots.txt`.
- **Accessibility:** persona toggle is a `radiogroup`; tabs follow the ARIA tabs pattern; the marquee is `aria-hidden` and has a visually hidden list; focus-visible rings; AA contrast checked for all token pairs; the compare slider uses a native range input.
- **Contact form:** RHF + zod (shared schema), honeypot, posts to `PUBLIC_API_URL/api/public/contact`; success/error inline states plus a toast.

## 9. Admin implementation notes

- **Same-site cookies:** in production the admin reaches the API under its own origin (Vercel/CF rewrite `admin.domain/api/* → api host`), so Better Auth cookies are first-party (`HttpOnly; Secure; SameSite=Lax`). In dev, the Vite proxy does the same.
- Route guard: a root loader calls `getSession`; anything unauthenticated redirects to `/sign-in?next=`.
- Forms: RHF + `zodResolver(sharedSchema)`; server field errors map back onto fields; unsaved-changes blocker.
- TanStack Query: one query key factory per resource; optimistic updates for tags/reorder; toasts on mutate.
- Uploads: XHR PUT for progress events; then `/complete`.

---

## 10. Security checklist

- [ ] **Secrets:** only `.env.example` committed with variable names; `.env*` gitignored; `env.ts` validates presence and never logs values.
- [ ] **Auth:** Better Auth, email + password, `disableSignUp: true`, admin created by script; scrypt hashing (Better Auth default); session cookies `HttpOnly`, `Secure` (prod), `SameSite=Lax`; "Keep me signed in" → `rememberMe`; session revocation on password change.
- [ ] **Authorization:** `requireAdmin` on every `/api/admin/*` router (test asserts every admin route returns 401 without a session).
- [ ] **Rate limiting:** login 5 / 15 min per IP + per email; contact 5 / hour per IP; global 300 / 15 min per IP; Better Auth's own limiter on. `trust proxy` set correctly for Render/Railway.
- [ ] **Validation:** zod on every body, query and param; `express.json({ limit: '100kb' })`; unknown keys stripped.
- [ ] **Headers:** `helmet()` (CSP on API responses, HSTS, noSniff, frameguard); Astro/Vercel headers set a CSP for the site (self, media domain, YouTube/Instagram embeds if used).
- [ ] **CORS:** explicit allowlist from `CORS_ORIGINS` (web + admin origins), `credentials: true` only for the admin origin; no wildcard.
- [ ] **CSRF:** SameSite cookies + Better Auth origin check (`trustedOrigins`); mutating admin routes require `Content-Type: application/json`.
- [ ] **Uploads:** signed PUT with fixed type/size, magic-byte sniffing, allowlist, no SVG, random keys, `nosniff`, objects never executed.
- [ ] **Contact spam:** honeypot, rate limit, length caps, store `contact_form_messages.sender_ip_hash` (salted SHA-256), never raw IPs; message text rendered as text, never HTML.
- [ ] **SQL:** Drizzle parameterised queries only; no string-built SQL.
- [ ] **Errors:** generic messages in production, no stack traces; structured logs via `pino` with redaction of auth headers/cookies.
- [ ] **Dependencies:** `pnpm audit` in CI (non-blocking at first); Renovate/Dependabot.
- [ ] **Deploy hook URL** stored as a secret env var only.
- [ ] Admin is `noindex` (`X-Robots-Tag` + meta).

---

## 11. Local development

- `docker compose up -d` → Postgres 16 on `127.0.0.1:5433` (port 5432 is often taken by a native install; override with `POSTGRES_HOST_PORT`), trust auth (local only, no password), volume `pgdata`. Creates two databases: `portfolio` (dev, `DATABASE_URL`) and `portfolio_test` (tests, `TEST_DATABASE_URL`).
- `pnpm i` → `pnpm db:migrate` → `pnpm db:seed` → `pnpm --filter api create-admin` → `pnpm dev` (runs api :4000, admin :5173, web :4321 in parallel).
- `.env.example` per app. Variable names: **api** `DATABASE_URL, TEST_DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, CORS_ORIGINS, ADMIN_EMAIL, ADMIN_PASSWORD, STORAGE_DRIVER, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, MEDIA_PUBLIC_BASE_URL, DEPLOY_HOOK_URL, IP_HASH_SALT, PORT`; **web** `PUBLIC_API_URL, PUBLIC_SITE_URL`; **admin** `VITE_API_URL` (empty in dev: proxy), `VITE_SITE_URL` (for "View site", default `http://localhost:4321`).

## 12. Testing

- **API:** Vitest + Supertest against `createApp()`; a test Postgres database (docker locally, service container in CI) migrated once per run, with each test wrapped in a transaction or truncated tables. Coverage: validation errors, auth (sign-in works, sign-up blocked, 401s), rate-limit 429s, CRUD happy paths, media validation (mismatched magic bytes → 422) with the local driver, contact flow, the `public/content` shape parsed by the shared schema.
- **shared:** schema unit tests.
- **admin:** Vitest + Testing Library + MSW for key forms (sign-in errors, skill add/remove, experience form validation).
- **web:** Vitest for pure helpers (stat auto-values, persona routing) plus Testing Library for islands (Terminal, CompareSlider, ContactForm). Optional Playwright smoke test later.

## 13. CI (GitHub Actions: `.github/workflows/ci.yml`, on `pull_request` + push to `main`)

Jobs (Node 22, pnpm via `pnpm/action-setup`, cache by store):

1. `lint` → `pnpm lint` (eslint + prettier --check)
2. `typecheck` → `pnpm typecheck` (tsc -b / astro check)
3. `test` → service `postgres:16-alpine` (health-checked, throwaway, trust auth), `TEST_DATABASE_URL` pointing at it,
   `pnpm test` (the API tests migrate it once per run)
4. `build` → `pnpm build` (no `PUBLIC_API_URL`, so the web build uses the seed **fixture content JSON** and CI doesn't
   need a running API)
5. `audit` → `pnpm audit --prod`, allowed to fail (report only)

**Built as (M20):** shared setup steps live in `.github/actions/setup` (pnpm from `packageManager`, Node from
`.nvmrc`, pnpm store cache, `pnpm install --frozen-lockfile`). Read-only token; a newer run on the same branch
cancels the older one. No secrets are needed.

## 14. Deployment plan (prep only)

| Piece   | Target                                                      | Notes                                                                                                               |
| ------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| web     | **Cloudflare Pages** or Vercel (static)                     | build `pnpm --filter web build`; deploy hook used by Publish                                                        |
| admin   | Vercel or CF Pages (SPA)                                    | SPA fallback; rewrite `/api/*` → API origin (first-party cookies)                                                   |
| api     | **Render** or Railway (Node web service)                    | `pnpm --filter api build && node dist/index.js`; run migrations as a pre-deploy command; health check `/api/health` |
| db      | **Neon** Postgres                                           | pooled connection string for the app, direct one for migrations                                                     |
| media   | Cloudflare R2 + custom domain                               | CORS on bucket: PUT from the admin origin only                                                                      |
| domains | `example.com` (web), `admin.example.com`, `api.example.com` | domain TBD                                                                                                          |

**Built as (M21):** step-by-step setup in [DEPLOY.md](./DEPLOY.md). The Studio is on Cloudflare Pages too; a Pages
Function (`apps/admin/functions/api/[[path]].ts`, setting `API_ORIGIN`) forwards `/api/*` to the API. The API is a
Render Blueprint (`render.yaml`, free plan): migrations run at the end of the build through Neon's direct connection
(`DIRECT_DATABASE_URL`), since the free plan has no pre-deploy step. The site's `_headers` (CSP with hashes of each
inline script) is written after every build; the Studio's is static.

---

## 15. Build order (milestones)

Each milestone is small, testable on its own, and ends with lint + typecheck + test green and **one commit**.

| #      | Milestone                                                                                                                                                                                               | Done when                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **0**  | **Repo init**: `git init`, .gitignore, pnpm workspace, `packages/config` (tsconfig/eslint/prettier), root scripts, CI-less                                                                              | `pnpm lint && pnpm typecheck` pass on an empty workspace                            |
| **1**  | **Scaffold apps**: empty Astro web, Vite admin, Express api (`/api/health`), `packages/shared`, `packages/tokens`; `pnpm dev` runs all three                                                            | the three dev servers start; health test passes                                     |
| **2**  | **Tokens + fonts**: tokens.css + Tailwind v4 theme in web & admin; a hidden `/_styleguide` page rendering colours, type scale, buttons (both themes, both personas)                                     | visual check against DESIGN.md; typecheck                                           |
| **3**  | **Database**: docker-compose, Drizzle config, all content tables + enums with the plain-English names from §4, first migration, seed script with the design copy                                        | `db:migrate` + `db:seed` succeed; schema test                                       |
| **4**  | **Auth**: Better Auth tables renamed per §4.2 (`admin_users`, `login_sessions`, …), `create-admin` script, sign-up disabled, `requireAdmin`, login rate limit                                           | Supertest: sign-in OK, sign-up 404/403, protected route 401→200, 6th login 429      |
| **5**  | **API hardening base**: helmet, CORS allowlist, error handler, zod `validate()` middleware, pino logging                                                                                                | tests for CORS rejection, error shape                                               |
| **6**  | **Public API**: `GET /public/content` (+ shared schema), `POST /public/contact` (honeypot, rate limit)                                                                                                  | contract test parses with shared zod; 429 test                                      |
| **7**  | **Admin content API**: profile, personas, sections, experiences(+highlights), skills/categories, terminal, channels, passions, projects, works, compare, settings, socials, messages, overview, reorder | CRUD tests per module; every admin route 401 test                                   |
| **8**  | **Media API**: storage driver interface, local driver, R2 driver, upload/complete/sniff/delete-in-use                                                                                                   | tests with the local driver incl. spoofed file → 422                                |
| **9**  | **Publish API**: `publish_history` + deploy hook (mockable)                                                                                                                                             | test with a mocked hook                                                             |
| **10** | **Admin shell + sign-in** (DESIGN §4.1–4.2), auth guard, theme toggle, UI kit                                                                                                                           | component tests for sign-in errors; manual login works                              |
| **11** | **Admin Overview** (§4.3): stats, profile & hero card, skills tags, media card with uploads, experience table, Publish button                                                                           | tests for skill add/remove; manual upload works                                     |
| **12** | **Admin editors I**: Profile & hero, About, Experience (forms, highlights, reorder)                                                                                                                     | form validation tests                                                               |
| **13** | **Admin editors II**: Skills, Projects, Creative & media, Media library page                                                                                                                            | tests                                                                               |
| **14** | **Admin editors III**: Messages inbox, Settings, empty/loading/error states, toasts, confirm modal, responsive drawer                                                                                   | tests                                                                               |
| **15** | **Public site static layout**: BaseLayout, SEO, Nav, Footer, theme bootstrap, persona routes `/` + `/creator`, build-time data loader with fixture fallback                                             | `astro build` passes; pages render with seed data                                   |
| **16** | **Public sections (Developer)**: Hero, About+Terminal, Experience accordion, Skills tabs, Contact form (live API)                                                                                       | island tests; contact posts to API                                                  |
| **17** | **Public sections (Creator)**: About cards, Now singing, Passions, Journey, Work gallery + lightbox, Compare slider, Toolkit                                                                            | island tests                                                                        |
| **18** | **Responsive pass**: mobile 390 + tablet per DESIGN §2, mobile menu sheet                                                                                                                               | manual check at 390/768/1024/1440                                                   |
| **19** | **Animations**: Lenis + GSAP setup, horizon rise/breathe/dim, reveal, timeline draw, marquees, cursor halo, count-up, rotating role, nav progress; reduced-motion branch                                | manual check with OS reduced-motion on/off; no console errors; Lighthouse perf ≥ 90 |
| **20** | **CI**: GitHub Actions workflow (lint, typecheck, test with Postgres service, build)                                                                                                                    | workflow green on a PR                                                              |
| **21** | **Deployment prep**: production env docs, Render/Railway config, Vercel/CF config + rewrites, Neon migration command, R2 bucket CORS notes, security header review                                      | docs + config files committed; dry-run build of each app                            |
