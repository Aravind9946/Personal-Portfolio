# DESIGN.md — Aravind portfolio + Studio admin

Source of truth for every visual decision. Derived from the PDFs in `/design`:

| File                                   | Pages    | What it shows                                                        |
| -------------------------------------- | -------- | -------------------------------------------------------------------- |
| `Moodboard — colour, type, motion.pdf` | 1        | Concept "Night-sky horizon", palette, type, components, motion rules |
| `Website — dark · Developer view.pdf`  | 3        | Desktop public site, dark theme, **Developer** persona               |
| `Website — light · Creator view.pdf`   | 4        | Desktop public site, light theme, **Creator** persona                |
| `Mobile — dark · Developer.pdf`        | 1 (tall) | Mobile public site, dark, Developer                                  |
| `Mobile — light · Creator.pdf`         | 1 (tall) | Mobile public site, light, Creator                                   |
| `Admin — sign in.pdf`                  | 1        | Admin login (dark)                                                   |
| `Admin — dashboard (dark).pdf`         | 2        | Admin "Overview" screen, dark                                        |
| `Admin — dashboard (light).pdf`        | 2        | Admin "Overview" screen, light                                       |

> **How values were measured.** The PDFs are flattened images with an OCR text layer, so there are no
> vector colours or font metadata. Hex values below were **pixel-sampled** from 2× renders; sizes were
> measured from line pitch, assuming the desktop frames are a **1440 px** viewport and the mobile frames a
> **390 px** viewport. Everything marked **(est.)** is an estimate; everything marked **(moodboard)** is
> stated explicitly in the moodboard and is authoritative.

---

## 0. Concept

**"Night-sky horizon."** Deep navy space, one soft blue sunrise on the horizon, quiet glass panels.
Professional first, with a warmer creative side underneath. **Dark is the default**; light mode keeps the
same structure for daytime reading. Keywords: **Calm · Luminous · Precise · Human**.

The site has **two independent switches**:

1. **Theme**: dark / light (sun/moon icon button in the nav).
2. **Persona**: `</> Developer` / `✦ Creator` (segmented pill in the hero). The persona changes the hero
   copy, stats, section set, nav links **and the accent colour** (Developer = blue, Creator = violet).

Only two of the four combinations are designed (dark+Developer, light+Creator). See Gaps §6.

---

## 1. Design tokens

### 1.1 Colour, dark theme (default)

| Token                     | Hex                                                         | Role                                                                                                                                    | Source                                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--bg`                    | `#050816`                                                   | Page ground ("Space")                                                                                                                   | moodboard                                                                                                                                                            |
| `--bg-sunken`             | `#060B1F`                                                   | Inputs, admin sidebar, nav bar fill (nav is `#050816` + blur, reads `#060918`)                                                          | sampled                                                                                                                                                              |
| `--surface`               | `#0A1028`                                                   | Cards, panels, stat strip, terminal, contact card                                                                                       | sampled. Moodboard "Orbit" `#0E1433` is the _tinted_ panel colour; on screen panels render as `#0A1028` (≈ Orbit at ~70 % over Space). Use `#0A1028` for flat fills. |
| `--surface-orbit`         | `#0E1433`                                                   | Moodboard panel colour, use for glass panels with `backdrop-filter`                                                                     | moodboard                                                                                                                                                            |
| `--surface-2`             | `#121A41`                                                   | Nested cards (experience highlights, skill cards), secondary buttons, tags, nav active pill                                             | sampled                                                                                                                                                              |
| `--surface-3`             | `#16215B`                                                   | Admin sidebar active item                                                                                                               | sampled                                                                                                                                                              |
| `--selected`              | `#1D275F`                                                   | Selected terminal command chip / selected segment fill                                                                                  | sampled                                                                                                                                                              |
| `--border`                | `#1C2142`                                                   | 1 px hairline on cards, nav bottom, table rows (seen `#171C41`–`#232459`)                                                               | sampled                                                                                                                                                              |
| `--border-strong`         | `#284087`                                                   | Expanded/active card outline (open experience card)                                                                                     | sampled                                                                                                                                                              |
| `--border-accent`         | `#3F6AD4`                                                   | Selected chip outline (contact form)                                                                                                    | sampled                                                                                                                                                              |
| `--text`                  | `#E8EDFF`                                                   | Headings, primary text                                                                                                                  | sampled                                                                                                                                                              |
| `--text-muted`            | `#A0A6C8`                                                   | Body copy, nav links, descriptions                                                                                                      | sampled                                                                                                                                                              |
| `--text-subtle`           | `#8E93B3`                                                   | Labels, captions, table headers, hint text                                                                                              | sampled                                                                                                                                                              |
| `--placeholder`           | `#696C72`                                                   | Input placeholder (reads neutral grey)                                                                                                  | sampled (est.)                                                                                                                                                       |
| `--accent` ("Lumen")      | `#4F7CFF`                                                   | Glow, focus rings, timeline dot, photo ring, badges, progress bar                                                                       | moodboard                                                                                                                                                            |
| `--accent-text` ("Halo")  | `#9DB4FF`                                                   | Accent text: eyebrows, "Right now" word, stat suffixes, links                                                                           | moodboard                                                                                                                                                            |
| `--accent-grad`           | `#A6B9FF → #829EFF` (left→right)                            | Gradient text on the second hero line ("with code.")                                                                                    | sampled (est.)                                                                                                                                                       |
| `--btn-primary-bg`        | `linear-gradient(180deg, #E2E8FF 0%, #B9C8FF 100%)`         | Primary button ("Let's talk", "Connect", "Sign in", "Send")                                                                             | sampled                                                                                                                                                              |
| `--btn-primary-fg`        | `#141B2F`                                                   | Primary button text                                                                                                                     | sampled                                                                                                                                                              |
| `--btn-primary-glow`      | `0 0 24px rgba(79,124,255,.45)`                             | Halo under primary buttons                                                                                                              | (est.)                                                                                                                                                               |
| `--ember` ("Ember")       | `#F4B36A`                                                   | Creative side only (moodboard). In designs used only for the "Photography" chip and admin "Video" badges (`bg #363346`, text `#DFB78C`) | moodboard                                                                                                                                                            |
| `--success`               | `#3FDB97`                                                   | "Live" status dot/text, terminal green dot                                                                                              | sampled                                                                                                                                                              |
| `--term-prompt`           | `#7BDAB2`                                                   | Terminal `➜` prompt                                                                                                                     | sampled                                                                                                                                                              |
| `--term-red/yellow/green` | `#FF6B65` / `#FDCA54` / `#3FDB97`                           | Terminal window dots                                                                                                                    | sampled                                                                                                                                                              |
| `--danger`                | `#FF6B6B`                                                   | Errors, destructive actions                                                                                                             | **not in design (est.)**                                                                                                                                             |
| `--warning`               | `#F4B36A`                                                   | Warnings (re-use Ember)                                                                                                                 | **not in design (est.)**                                                                                                                                             |
| Hero horizon glow         | `#4F7CFF` radial → transparent; rim line `#9DB4FF` at ~60 % | Arc behind hero                                                                                                                         | sampled                                                                                                                                                              |
| Stars                     | `#9DB4FF` / white at 40–90 % opacity, 1–2 px                | Twinkling dots in hero sky                                                                                                              | sampled                                                                                                                                                              |

### 1.2 Colour, light theme

The light designs use **two different accents**: the public **Creator** view is violet, the **admin**
(and the moodboard's "Light" swatches) is blue. Neutrals are shared.

| Token           | Hex                | Role                                                                           | Source                                     |
| --------------- | ------------------ | ------------------------------------------------------------------------------ | ------------------------------------------ |
| `--bg`          | `#F6F7FC`          | Page ground (public pages show a faint dot grid on top)                        | moodboard light swatch / sampled `#F6F7FB` |
| `--bg-sunken`   | `#F6F7FC`          | Inputs (filled, no contrast with page)                                         | sampled                                    |
| `--surface`     | `#FFFFFF`          | Cards, nav, sidebar, contact card                                              | moodboard                                  |
| `--surface-2`   | `#EEF2FB`          | Secondary buttons, admin media tiles, avatar placeholder                       | sampled                                    |
| `--border`      | `#E5E8F1`          | Hairline (seen `#E0E3F1`–`#E9E9F0`)                                            | sampled                                    |
| `--text`        | `#0A0F22`          | Headings, primary text (moodboard `#0A1020`)                                   | moodboard/sampled                          |
| `--text-muted`  | `#5A5E79`          | Body copy, nav links                                                           | sampled                                    |
| `--text-subtle` | `#6B6F86`          | Labels, captions, table headers                                                | sampled                                    |
| `--placeholder` | `#818284`          | Placeholder                                                                    | sampled (est.)                             |
| `--dot-grid`    | `#A5A9B9` at ~35 % | 1 px dots on a ~32 px grid behind content                                      | sampled (est.)                             |
| `--success`     | `#41DC99`          | "Live"                                                                         | sampled                                    |
| `--ember`       | `#C2701E`          | Light-mode Ember (moodboard); admin "Video" badge `bg #FFF1DE`, text `#A06839` | moodboard                                  |
| `--danger`      | `#D93A3A`          | **not in design (est.)**                                                       | —                                          |

**Light accent, Developer / admin (blue):**

| Token             | Hex       | Role                                                                                                                       |
| ----------------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `--accent`        | `#3455E0` | Primary button fill (admin "Publish changes", "Add": gradient `#4162E4 → #3454DB`), active badge, checkbox, drop-zone icon |
| `--accent-text`   | `#3E51AF` | Tag text / links (tag text reads `#535FB3`)                                                                                |
| `--accent-tint`   | `#EAF0FF` | Active nav item, tags, selected segment                                                                                    |
| `--accent-tint-2` | `#F3F6FF` | Drop zone fill; dashed border `#C1CCEA`                                                                                    |

**Light accent, Creator (violet):**

| Token                  | Hex                                                                                 | Role                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `--accent`             | `#6E3FD6`                                                                           | Eyebrows, "Right now" word, stat "+", timeline dots (`#7B4CF0`), slider fill, icons          |
| `--accent-grad`        | `#6F3FD5 → #A14BD7`                                                                 | Gradient text on "I tell stories."                                                           |
| `--accent-tint`        | `#F1EDFE`                                                                           | Nav active pill, badges ("Freelance", "Now"), icon tiles, selected chip fill                 |
| `--accent-tint-border` | `#E5DCF5`                                                                           | Tool chips (second marquee row)                                                              |
| `--accent-border`      | `#8769EC`                                                                           | Selected chip outline (contact form)                                                         |
| `--timeline-line`      | `#BCA8F6`                                                                           | Timeline track                                                                               |
| `--ink-deep`           | `#1B0F3D`                                                                           | **Selected** pill/chip fill (persona toggle "Creator", "Singing", "All", "AI video & image") |
| `--btn-primary-bg`     | `#0A0F23`                                                                           | Primary button fill ("Connect", "Explore my creative work", "Send"); text `#F9FAFB`          |
| Hero horizon glow      | `#D9D1FF` lavender → transparent                                                    | Arc behind hero                                                                              |
| Contact card glow      | `#DCCFFA` radial top-left, faint violet bottom-right; top border fades to `#C9B7F7` |

**Creator, dark (not designed, est.)**: accent `#8B6CFF`, accent-text `#B9A6FF`, grad `#B9A6FF → #9C7BFF`.
**Developer, light (not designed, est.)**: use the admin blue set above. See Gaps.

### 1.3 Media placeholder gradients (Creator "Selected work" cards)

Used when a work has no poster image. Direction ≈ 135° (top-left → bottom-right):

| Card              | From             | To               |
| ----------------- | ---------------- | ---------------- |
| Ad: product video | `#141F4D`        | `#7839E8`        |
| Ad: logo launch   | `#121A34`        | `#4D44DF`        |
| Reel              | `#1F1948`        | `#D42777`        |
| Short film        | `#0F1B33`        | `#397FF1`        |
| AI film           | `#472D9B`        | `#08B1D2`        |
| Song              | `#2D225E`        | `#A252EF`        |
| Compare "raw"     | `#69717E`        | `#3A4354` (grey) |
| Compare "final"   | `#7658F6` radial | `#0A071C`        |

### 1.4 Typography

| Family                | Use                                                        | Source         |
| --------------------- | ---------------------------------------------------------- | -------------- |
| **Manrope 700**       | Headlines, tracking **−3 %** (`-0.03em`)                   | moodboard      |
| **Manrope 600**       | Card titles, stat numbers, logo wordmark (`ARAVIND`, caps) | sampled (est.) |
| **Inter 400 / 500**   | Body and UI, **16–17 px at 1.6**                           | moodboard      |
| **Inter 600**         | Buttons, chips, field labels in bold contexts              | (est.)         |
| **Small-caps labels** | Inter 600, **12 px, +18 % tracking** (`0.18em`), uppercase | moodboard      |
| **Monospace**         | Terminal widget (`whoami` …). Looks like JetBrains Mono    | (est.)         |

Type scale (desktop @1440 / mobile @390). Line-heights and sizes are **(est.)** unless noted:

| Level                       | Font               | Desktop                                                      | Mobile | Line-height | Tracking          | Example                                         |
| --------------------------- | ------------------ | ------------------------------------------------------------ | ------ | ----------- | ----------------- | ----------------------------------------------- |
| display                     | Manrope 700        | 80 px                                                        | 42 px  | 1.05        | −0.03em           | "Hi, I'm Aravind. / I build with code."         |
| h1 (moodboard / admin hero) | Manrope 700        | 64 px (admin sign-in measures ~44 px; "Welcome back" ~32 px) | 40 px  | 1.05        | −0.03em           | "Night-sky horizon." / "Your site, your story." |
| h2 (section)                | Manrope 700        | 56 px                                                        | 34 px  | 1.08        | −0.03em           | "Where I've been building"                      |
| h3 (card title)             | Manrope 600        | 22 px                                                        | 20 px  | 1.3         | −0.01em           | "Software Developer · RealSoft"                 |
| h4 (sub-card / tile title)  | Inter 600          | 16 px                                                        | 16 px  | 1.4         | 0                 | "Front end", "Node.js"                          |
| stat number                 | Manrope 600        | 32 px                                                        | 30 px  | 1.1         | −0.02em           | "2.8yrs", "15+"                                 |
| admin page title            | Manrope 700        | 28 px                                                        | 24 px  | 1.2         | −0.02em           | "Overview"                                      |
| admin card title            | Manrope 600        | 18 px                                                        | 18 px  | 1.3         | 0                 | "Profile & hero"                                |
| body-lg (hero lead)         | Inter 400          | 18 px                                                        | 17 px  | 1.65        | 0                 | Hero description                                |
| body                        | Inter 400          | 17 px                                                        | 16 px  | 1.7         | 0                 | About paragraphs                                |
| body-sm                     | Inter 400          | 15 px                                                        | 15 px  | 1.55        | 0                 | Card descriptions, form text                    |
| small / caption             | Inter 400          | 13 px                                                        | 13 px  | 1.5         | 0                 | Stat labels, meta lines, footer                 |
| label (eyebrow)             | Inter 600          | 12 px                                                        | 12 px  | 1.4         | 0.18em, uppercase | "ABOUT THE DEVELOPER"                           |
| field label                 | Inter 500          | 13 px                                                        | 14 px  | 1.4         | 0                 | "Name", "Email"                                 |
| button                      | Inter 600          | 15 px                                                        | 16 px  | 1           | 0                 | "Explore my dev work"                           |
| nav link                    | Inter 500          | 14 px                                                        | —      | 1           | 0                 | "Home"                                          |
| chip                        | Inter 500          | 14 px (marquee 16 px)                                        | 15 px  | 1           | 0                 | "Node.js"                                       |
| mono                        | JetBrains Mono 400 | 13 px                                                        | 13 px  | 1.9         | 0                 | Terminal lines                                  |

Emphasis inside headings: second hero line uses the accent gradient. In stat numbers the unit/suffix
(`yrs`, `+`) uses `--accent-text`.

### 1.5 Spacing, radius, shadow, borders, layout (est.)

- **Spacing scale (4 px base):** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128.
- **Section rhythm:** `padding-block: 128px` desktop / `72px` mobile; eyebrow→h2 gap 12 px; h2→content 40 px (desktop) / 24 px (mobile).
- **Card padding:** 24–28 px desktop, 20–24 px mobile. Sub-cards 16–20 px.
- **Gaps:** card grid 16 px; chip gap 8–12 px; form field gap 16 px.
- **Radius:** `--r-xs 6` (tags, badges), `--r-sm 10` (buttons, inputs, chips in admin), `--r-md 14` (sub-cards, tiles, terminal chips),
  `--r-lg 20` (cards, stat strip, terminal), `--r-xl 32` (contact card, hero motif card), `--r-full 999` (pills, persona toggle, public chips, avatar, photo).
- **Borders:** every card/input/chip has a **1 px hairline** (`--border`). Active/selected = `--border-accent`. Drop zone = 1 px **dashed**.
- **Shadows:**
  - dark: no drop shadows; elevation comes from **glow**. Primary button `0 0 24px rgba(79,124,255,.45)`; expanded card adds `0 0 0 1px var(--border-strong)`.
  - light: `--shadow-sm 0 1px 2px rgba(16,20,50,.04)`, `--shadow-md 0 8px 24px rgba(20,24,60,.06)` (cards),
    `--shadow-lg 0 24px 60px rgba(40,30,90,.10)` (contact card, now-singing card), primary button `0 8px 20px rgba(10,15,35,.25)`.
  - hover lift: `translateY(-2px)` + one shadow step ("Glass card, 1 px hairline, soft lift on hover", moodboard).
- **Glass:** panels `background: color-mix(in srgb, var(--surface-orbit) 70%, transparent); backdrop-filter: blur(12px)`.
- **Container:** max-width **1200 px**, side gutter 24 px (desktop) / 20 px (mobile, 390 frame shows 20 px). Nav content uses the same container.
- **Grid:** 12 columns, 24 px gutter on desktop; 4 columns, 16 px gutter on mobile.
  - About: 7 / 5 split (text / widget). Contact card: 5 / 7 split inside the card.
  - Stats strip: 4 equal cells (desktop, max-width ~780 px, centred) → 2×2 (mobile).
  - Experience highlights: 2 cols → 1 col. Skill cards: 3 cols → 2 cols. Gallery: 3 cols → horizontal swipe. Toolkit cards: 4 + 2 (wide) → 2 cols.
- **Nav height:** 72 px desktop / 64 px mobile. Sticky, translucent with blur, 1 px bottom border, **scroll-progress bar** (2 px, accent) on the bottom edge.
- **Admin:** sidebar 240 px; content fills the rest (measured ~1130 px at 1440) up to 1160 px, with 28 px padding; sign-in is a 50 / 50 split. Below 1024 px the sidebar becomes a drawer behind a menu button (Q16).

### 1.6 Iconography & imagery

- Logo: 4-point sparkle `✦` (accent outline) + wordmark **ARAVIND** (Manrope 700 caps).
- Icons are thin 1.5 px line icons (sun, moon, menu, lock, arrow-up, upload, play, ⇆, ×, chevrons). Use **Lucide**.
- Profile photo: circle (~110 px desktop / 104 px mobile) with 2 px accent ring + outer glow.
- All copy in square brackets (`[YOUR PHOTO]`, `[N]`, `[BRAND]` …) is placeholder content, editable from the admin.

---

## 2. Responsive behaviour

Only **desktop (1440)** and **mobile (390)** are designed. Proposed breakpoints (Tailwind defaults):
`sm 640`, `md 768`, `lg 1024`, `xl 1280`. Tablet (768–1023) is **inferred** (see Gaps).

| Area              | Desktop (≥1024)                                                                      | Tablet (768–1023, inferred)               | Mobile (<768)                                                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------ | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nav               | Logo · centred links (pill on active) · theme btn · primary "Connect"                | Logo · theme · menu button (links hidden) | Logo · theme btn (48 px square, r 14) · **menu btn** (48 px square, filled primary). Menu panel not designed                                                                                                |
| Scroll progress   | 2 px accent line under nav                                                           | same                                      | same                                                                                                                                                                                                        |
| Hero              | Centred column, display 80 px, buttons inline, stats 4-in-a-row                      | display ~60 px, stats 4-in-a-row          | display 42 px, CTAs **full-width stacked**, stats **2×2**, hint text shortened to "Flip the switch · scroll ↓"                                                                                              |
| Horizon arc       | Huge circle, top at ~140 px, spans past both edges, glow continues behind About      | same                                      | Arc flatter, crosses behind the photo                                                                                                                                                                       |
| About             | 2 cols: text (7) + widget (5)                                                        | stack, widget below                       | stack; terminal widget full width; command chips become a **single horizontally scrolling row**; terminal title becomes "tap a command"; 2nd paragraph shortened ("…ChatGPT, Claude and Gemini every day.") |
| Creator About     | text + channel/blog cards (2 cols) left; Now-singing + Tap-a-passion cards right     | stack                                     | stack: text → channel/blog cards (2 cols, icon tile above text) → Now singing → Tap a passion                                                                                                               |
| Experience (dev)  | timeline rail left; card header row with "Hide details" button right; highlights 2×2 | same                                      | title wraps; "Hide details" moves **under** the meta line; highlights 1 col                                                                                                                                 |
| Journey (creator) | badge right-aligned in card header                                                   | same                                      | badge moves **above** the title                                                                                                                                                                             |
| Skills marquee    | 2 full-bleed rows, edge fade                                                         | same                                      | same, larger chips relative to width                                                                                                                                                                        |
| Skill tabs        | tab row + intro + 3 cards in a bordered panel                                        | same                                      | **panel border removed**, tabs scroll horizontally and bleed to edge, cards 2 cols                                                                                                                          |
| Gallery (creator) | filter segmented control right of heading; 3-col grid                                | 2 cols                                    | filter row below heading (pills); **horizontal swipe carousel** with peek of next card + "Swipe for more →"                                                                                                 |
| Compare           | 2 cols: text (left) + slider (right)                                                 | stack                                     | stack, slider full width                                                                                                                                                                                    |
| Contact           | One card, 2 cols: heading/email/socials left, form right                             | stack                                     | stack; socials become 4 equal buttons (label "Insta"); reason chips wrap 2×2; side chips 2 equal; Name/Email stacked; Send full width                                                                       |
| Footer            | © left; "Back to top" + "Admin" right                                                | same                                      | centred, links row above ©                                                                                                                                                                                  |
| Admin sidebar     | fixed 240 px                                                                         | collapsible (inferred)                    | **not designed** (propose off-canvas drawer + top bar)                                                                                                                                                      |
| Admin tables      | 4-column table                                                                       | same                                      | **not designed** (propose stacked rows / cards)                                                                                                                                                             |
| Admin forms       | 2-col card grid                                                                      | 1 col                                     | 1 col                                                                                                                                                                                                       |
| Sign-in           | 50 / 50 split (brand / form)                                                         | form only + small brand                   | **not designed** (propose form only, logo on top)                                                                                                                                                           |

---

## 3. Public website (in order)

Shared chrome: sticky **Nav** → sections → **Footer**. Body has the dark starfield (dark) or dot grid (light).

**Built as (decisions, M15):** the side chosen in Settings ("default view") opens at `/`; the other side is at
`/developer` or `/creator`, each with its own title, description, canonical link and share image. Theme on first
visit follows Settings (`system` = the device), then the visitor's choice is remembered on this browser. Nav links
for hidden sections are left out. The footer's Admin link opens the Studio sign-in page. A "Skip to content" link
appears on keyboard focus. Below `lg` the nav shows only the logo and the theme button until the phone menu (M18).

**Built as (decisions, M16, Developer side):**

- **Projects section (Q5: yes):** after Experience, eyebrow `PROJECTS`, h2 `Things I've built` (editable in Studio →
  Projects). Cards like Selected work: 16:10 cover (or an accent gradient), title, summary, technology tags,
  `Source code ↗` / `Live demo ↗`. Featured first. Left out (with its nav link) while there are no projects.
- **Open-to-work badge (Q8):** pill with a green dot above the greeting, Developer hero only, when switched on.
- **Headline gradient:** Developer = the last two words ("with code."); Creator = the whole line.
- **"Explore my dev work"** scrolls to the first section after the hero; "Let's connect" to Contact.
- **Side switch** is two links (`aria-current="page"`): each side is its own page.
- **Terminal:** commands without output are hidden until output is added in the Studio.
- **Experience:** "Show details" only when an entry has a description or highlights; meta line =
  company note · extra info · `Mon YYYY — Present` (dates left out until set).
- **Skills tabs:** skills marked "show as card" get a card; the group's other skills follow as chips.
- **Contact states (agreed):** sending = spinner + "Sending…"; sent = "Thanks, your message is on its way." /
  "I'll reply to {email} soon." + "Send another message"; failed = red alert with the API's message, else
  "Couldn't send your message. Please try again, or email me directly." Social buttons appear once they have a link;
  the email is a mailto link once it is a real address.
- Rolling words, count-up, marquee drift, typing and the self-drawing rail come with the animations (M19).

**Built as (decisions, M17, Creator side):**

- **Work playback (Q10):** uploaded videos (and songs with only an audio file) play in a lightbox; YouTube links play
  in the same lightbox through `youtube-nocookie.com`, loaded only after the click; other links (Instagram…) open in
  a new tab. Cards with nothing to play show no play button. Lightbox closes with ×, Esc or a click outside.
- **Now singing (Q11):** plays the uploaded audio of the work marked "Now singing", with a progress bar; with no
  audio but a link, the button opens the link in a new tab; with neither, the button is greyed out.
- **Gallery filter:** only types that have works are offered (Films = short films + AI films).
- **Tap a passion:** every passion is a chip; passions without a description show just the bold name.
- **Channel / blog cards** become links once they have a URL.
- **Compare card** is its own section after the gallery (Settings → "Before / after"); one native range drives both
  the handle on the picture and the slider below. Without images it uses the §1.3 placeholders.
- **Toolkit cards:** 4 across, the last two wide when there are 4 + 2.

**Built as (decisions, M18, responsive):**

- **Phone / tablet menu (below `lg`):** the filled menu button (48 px, r 14) opens a solid panel under the nav bar:
  large section links (active one with the accent pill), the Developer / Creator switch at full width, and a
  full-width "Connect". The page behind dims and stops scrolling. Esc (focus back on the button), the backdrop, a
  link, tabbing out of the nav or widening past `lg` close it; the button reads "Open menu" / "Close menu" (☰ / ×).
- **Gallery filter** sits beside the heading from `lg`; below that it goes under the heading.
- Horizontally swiped rows (terminal commands, skill tabs, gallery) hide their scrollbars.
- The About paragraph shortened on phones in the mock is content, so it isn't cut automatically.

### 3.1 Nav

- **Logo** `✦ ARAVIND` (links to top).
- **Links (Developer):** Home · About · Experience · Skills · Contact.
- **Links (Creator):** Home · About · Journey · Work · Toolkit · Contact.
- Active link = pill (`--surface-2` dark / `--accent-tint` light, accent text). Scroll-spy updates it.
- **Theme button** (square, bordered): shows ☀ in dark (switch to light), ☾ in light.
- **"Connect"** primary button → scrolls to Contact.
- Bottom hairline + **scroll-progress bar** (accent, grows left→right).

### 3.2 Hero

Layout: centred column inside the horizon arc.

1. **Photo** circle, accent ring + glow. Placeholder `[YOUR PHOTO]` (mobile `[PHOTO]`).
2. **Persona toggle**: segmented pill: `</> Developer` | `✦ Creator`. Selected = light pill (dark theme) / `--ink-deep` pill (light theme).
3. **Headline** (display):
   - Developer: `Hi, I'm Aravind.` / `I build with code.` ("with code." in accent gradient; "I build" in text colour).
   - Creator: `Hi, I'm Aravind.` / `I tell stories.` (whole 2nd line gradient violet→magenta).
4. **Rotating role**: `Right now:` + accent word that rolls vertically through a list:
   - Developer: Node.js developer → SQL problem-solver → AI-native builder → DevOps tinkerer → (loop)
   - Creator: Singer → Filmmaker → AI video artist → Actor → (loop)
5. **Lead** (body-lg, muted):
   - Developer: "A software developer with 2.8 years of building ERP systems, Node.js apps and AI-assisted tools. Fast learner, database-minded, AI-native."
   - Creator: "Singer, actor and filmmaker. I make reels, ads and short films, blend AI shots with real footage for cinematic VFX, and explain science in Malayalam."
6. **CTAs:** primary `Explore my dev work` / `Explore my creative work` (→ next section); secondary `Let's connect` (→ Contact).
7. **Stats strip** (4 cells divided by hairlines):
   - Developer: `2.8yrs` Professional experience · `15+` Tools & technologies · `[N]+` Node.js projects · `3` AI assistants, daily
   - Creator: `[N]+` Songs posted · `[N]+` Reels & short films · `[N]+` Brands as freelancer · `1` Science channel (Malayalam)
8. **Hint:** `Flip the switch · scroll to explore ↓` (mobile: `Flip the switch · scroll ↓`).

Media: profile photo. Background: horizon arc (CSS radial gradients + one large circle border), stars (dark).

### 3.3 About

**Developer**: eyebrow `ABOUT THE DEVELOPER`; h2 `Developer by profession.` / `Curious by nature.`

- ¶1 "I'm a software developer at RealSoft, where I work across the stack of an ERP product: the screens people use every day, and the SQL underneath that keeps them fast and correct. Outside work I build Node.js projects, and that's where I want to grow."
- ¶2 "In the AI era, the language is no longer the limit. I pick up new stacks quickly and use ChatGPT, Claude and Gemini every day, both to ship faster and to build AI features into real products."
- **Terminal widget** (right): window dots, title `aravind@portfolio: ~ (click a command)` (mobile: `tap a command`). Body:
  ```
  ➜ ~ whoami
  Aravind — software developer, 2.8 years
  Node.js by choice · SQL by experience
  ➜ ~ ▋
  ```
  Command chips: `whoami` (selected) · `cat experience` · `ls stack` · `ai --tools` · `cat goals`. Clicking a chip "types" the command and prints its output. Only `whoami` output is designed.

**Creator**: eyebrow `ABOUT THE CREATOR`; h2 `I sing, act, shoot` / `and build worlds with AI.`

- ¶1 "From school and college stages to reels, ads and short films, I've always been making something. Today I blend real footage with AI-generated shots and rich VFX to make videos that feel cinematic."
- ¶2 "I also explain science to people, in Malayalam, through my YouTube channel and blog. Astronomy is the part I never stop looking up at." (mobile: "I also explain science in Malayalam through my YouTube channel and blog. …")
- Link cards: ▶ `[CHANNEL NAME]` / `YouTube · science in Malayalam`; 📄 `[BLOG NAME]` / `Science blog`.
- **Now singing** card: label `Now singing`; round play button (ink-deep); `[SONG TITLE] — cover`; `Vocals by Aravind · recorded in BandLab`; animated equaliser bars (accent); progress bar.
- **Tap a passion** card: chips Singing (selected) · Instruments · Acting · Filmmaking · AI + VFX · Photography · Drawing · Science · Astronomy. Below: **bold name** + description: "**Singing.** Many songs sung and shared on social media; music is home." (only this description is designed).

### 3.4 Experience (Developer) / Creative journey (Creator)

**Developer**: eyebrow `EXPERIENCE`; h2 `Where I've been building`. Vertical timeline rail (accent, fades out) with a dot per entry (filled = current/expanded, hollow = collapsed).

- Card 1 (expanded, accent border): `Software Developer · RealSoft`; meta `Formerly Coral Business Solution · ERP software · [START MONTH YEAR] — Present`; button `Hide details ⌃`. Highlights 2×2:
  - **Front end**: ERP screens and modules in HTML, CSS, JavaScript and jQuery.
  - **SQL functions behind APIs**: Writing the database functions the application's APIs call.
  - **Complex data work**: Heavy queries, reports and business logic in SQL.
  - **Database operations**: Managing DB servers, backups, and querying across two integrated databases.
- Card 2 (collapsed): `Independent builder · in parallel` (mobile: `Independent builder`); meta `Node.js · AI integrations · DevOps`; button `Show details ⌄`. Expanded content not designed.

**Creator**: eyebrow `CREATIVE JOURNEY`; h2 `From festival stages to brand films`. Timeline with violet dots, every card always expanded (title + description + badge):

1. **Freelance creator for brands**: badge `Freelance`: "Advertisements, reels, logo launch videos and product videos for multiple companies, from concept to final edit."
2. **AI filmmaker & VFX**: `Now`: "Integrating AI-generated video into real footage to make cinematic films with rich VFX."
3. **Actor & creator in reels**: `Social media`: "Acted in and created many short-story reels; edited many videos along the way."
4. **Singer on social media**: `Music`: "Sang many songs and shared them with my audience online."
5. **School & college stages**: `Where it began`: "Singing and acting at school and college festivals throughout my education."

### 3.5 Selected work (Creator only)

Eyebrow `SELECTED WORK`; h2 `Made to be watched`; filter: **All** · Ads · Reels · Films · Music.
Cards (media 16:10 with type badge top-left + centred white play button; body with title + meta):

| Badge      | Title                   | Meta                             |
| ---------- | ----------------------- | -------------------------------- |
| Ad         | `[BRAND] product video` | Freelance · concept, shoot, edit |
| Ad         | `[BRAND] logo launch`   | Freelance · motion & VFX         |
| Reel       | `[REEL TITLE]`          | Actor & creator · short story    |
| Short film | `[SHORT FILM TITLE]`    | Writer, actor, editor            |
| AI film    | `[AI FILM TITLE]`       | AI shots + real footage + VFX    |
| Song       | `[SONG TITLE] — cover`  | Vocals · BandLab                 |

**Compare card** (below grid): label `Drag to compare`; h3 `Real footage → cinematic AI + VFX`; text "I shoot the real scene, generate shots with AI video tools, then composite them into one cinematic film."; before/after image with draggable ⇆ handle, captions `[RAW FOOTAGE]` / `[AI + VFX FINAL]`; range slider `Before ——●—— After`.

### 3.6 Skills (Developer) / Creative toolkit (Creator)

**Developer**: eyebrow `SKILLS`; h2 `My dev toolkit, always growing`.

- **Marquee row 1** (drifts left): HTML · CSS · jQuery · SQL · PostgreSQL · MongoDB · NoSQL · GitHub Actions · Node.js · Express · Bun · JavaScript …
- **Marquee row 2** (drifts right): REST APIs · Hosting · ChatGPT · Claude · Gemini · CI/CD · Deployment · DB Backups …
- **Tabbed panel**: Backend (selected) · Frontend · Databases · DevOps · AI tools. Backend intro: "Where I want to go deepest: APIs and services in JavaScript runtimes." Cards: **Node.js**: My main focus for personal projects and APIs. **Express**: Routing, middleware and REST services. **Bun.js**: A fast runtime I use for newer projects. (Other tabs not designed.)

**Creator**: eyebrow `CREATIVE TOOLKIT`; h2 `Tools behind the films and music`.

- Row 1 (white chips): Science · Singing · Acting · Reels · Short films · Ads · AI video · VFX · Photography · Drawing · Astronomy
- Row 2 (violet-tint chips): Kling · Flow · Magi · Seedream · ElevenLabs · BandLab · CapCut · GPT · Gemini · Claude · Higgsfield · Seedance
- Tabs: **AI video & image** (selected) · Voice & music · Editing & VFX · AI assistants. Intro: "Generating shots and stills on Higgsfield, then blending them into real footage." Cards: **Higgsfield**: My hub for AI photo and video generation. **Seedance**: AI video generation. **Kling**: Cinematic AI video shots. **Flow**: AI filmmaking scenes. **Magi**: AI video generation. **Seedream**: AI image generation.

### 3.7 Contact (both personas, same copy)

One large card with glows (blue dark / violet light) and a faint dot grid.

- Left: eyebrow `CONNECT`; h2 `Code or camera,` / `let's make it` / `together.`; `[YOUR EMAIL]`; social buttons `GitHub` · `LinkedIn` · `YouTube` · `Instagram` (mobile `Insta`).
- Right (form):
  - `1 · Why are you reaching out?` single-select chips: **Job opportunity** (default) · Freelance project · Collaboration · Just saying hi
  - `2 · Which side of me?` single-select chips: Development / Tech · Creative / Media (defaults to current persona)
  - `Name`, `Email` (side by side desktop), `Message` (textarea, resizable). Placeholder changes with side: Dev "Tell me about the role, the stack and your team…", Creative "Tell me about the creative role and your team…" (placeholder probably also varies by reason: not designed).
  - Submit: `Send · {reason} →` (label mirrors the selected reason).
- Success / error / loading states **not designed**.

### 3.8 Footer

Hairline on top. `© 2026 Aravind · Built with care (and a little AI)` · `↑ Back to top` · `🔒 Admin` (links to admin login).

### 3.9 Animations & interactions (moodboard + implied)

| Effect                   | Spec                                                                                                                                                                                          | Reduced-motion fallback |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **Horizon arc**          | "Slowly breathes" (glow opacity/scale loop ~6 s); **rises** on page load (translateY 40→0 + fade, ~1.2 s, ease-out); **dims** as you scroll away (ScrollTrigger scrub on hero, opacity 1→0.3) | static arc              |
| **Reveal on scroll**     | fade + **24 px rise, 600 ms, staggered 60 ms** (moodboard)                                                                                                                                    | simple 200 ms fade      |
| **Cursor halo**          | soft radial light (accent, ~240 px, low opacity) follows the pointer over cards (`--mx/--my` CSS vars)                                                                                        | off                     |
| **Skill marquee**        | two rows drift in **opposite directions**, infinite, edge-fade mask; pause on hover                                                                                                           | static wrapped rows     |
| **Timeline**             | rail **draws itself** as you scroll (scaleY scrub), dots pop when reached                                                                                                                     | rail fully drawn        |
| **Rotating role**        | vertical roll every ~2.2 s                                                                                                                                                                    | static first word       |
| **Terminal**             | clicking a command types it (~30 ms/char) then prints output; blinking block cursor                                                                                                           | instant output          |
| **Persona flip**         | content cross-fade; accent colour transitions; toggle pill slides                                                                                                                             | instant swap            |
| **Theme switch**         | colour transition 300 ms (or View Transition)                                                                                                                                                 | instant                 |
| **Stats**                | count-up on first view                                                                                                                                                                        | final number            |
| **Nav**                  | scroll-progress bar; active-link pill follows scroll-spy                                                                                                                                      | same (no animation)     |
| **Stars**                | slow twinkle                                                                                                                                                                                  | static                  |
| **Cards**                | hover lift −2 px + shadow/glow + border brighten                                                                                                                                              | no transform            |
| **Experience accordion** | height auto animation + chevron rotate                                                                                                                                                        | instant                 |
| **Now singing**          | equaliser bars bounce while playing; progress bar fills                                                                                                                                       | static bars             |
| **Compare slider**       | drag handle or range input; clip-path reveal                                                                                                                                                  | same (user-driven)      |
| **Gallery filter**       | FLIP re-layout of cards                                                                                                                                                                       | instant                 |
| **Buttons**              | primary: glow intensifies on hover; press scale .98                                                                                                                                           | no scale                |
| Smooth scroll            | Lenis for the page; anchor links glide                                                                                                                                                        | native scroll           |

**Built as (decisions, M19, motion):** all motion lives in `apps/web/src/motion/` and starts on `astro:page-load`,
stops on `astro:before-swap`. One `gsap.matchMedia()` with a motion branch and a reduced branch (reveals become a
0.2 s fade; numbers, words, marquee rows and the timeline rail show their final state). Elements that reveal carry
`data-reveal`; cards that get the halo carry `data-halo`. Lenis runs on GSAP's ticker; in-page `#` links are
handled by our own click handler so they glide (Lenis honours each section's scroll margin) and the address bar still
updates; Lenis pauses while the phone menu is open. Scroll progress and scroll-spy run in both branches. Theme switch
cross-fades with the View Transition API where the browser has it (instant otherwise). Switching sides morphs the
side-switch pill with Astro's view transition (`side-switch-pill`). Gallery filter re-layout uses GSAP Flip. Terminal
types only commands the visitor clicks. Twinkle, cursor blink and equaliser bars are CSS animations under
`prefers-reduced-motion: no-preference`.

---

## 4. Admin panel ("ARAVIND Studio")

Only **Sign in** and **Overview** are designed (each in dark + light for Overview). Other sidebar destinations
are listed with proposed contents derived from the public site.

### 4.1 Sign in (dark)

- Split 50/50 with a vertical hairline.
- **Left (brand):** logo; horizon arc; eyebrow `STUDIO`; h1 `Your site, your story.` / `Keep it fresh.`; text "Update your photo, skills, experience and videos. Changes go live when you publish." (design said "…on your website instantly"; changed to match the Publish model, Q14)
- **Right (form):** h2 `Welcome back`; sub `Sign in to manage your website.`; `Email` (placeholder `you@example.com`); `Password` (masked); checkbox `Keep me signed in`; ~~link `Forgot password?`~~ (hidden until an email provider exists, Q15; reset with `pnpm --filter api create-admin`); primary full-width `Sign in`; info box with lock icon `Private area: only you can sign in here.`; link `← Back to website`.
- States not designed: invalid credentials, rate-limited, loading. Built as: the API's message in a danger-outlined alert above the fields (`Invalid email or password`, `Too many sign-in attempts. Try again in 15 minutes.`), fallback `Something went wrong. Please try again.`; field errors under each field; spinner in the button while signing in.
- Below 1024 px the split stacks: form first, brand panel under it (Q16).

### 4.2 Shell (all admin screens)

- **Sidebar:** `✦ ARAVIND Studio`; group label `CONTENT`; items: Overview · Profile & hero · About · Experience · Skills · Projects · Creative & media · Messages (accent count badge, e.g. `3`) · Settings. Active item = filled pill. Bottom: user card (gradient avatar circle, `Aravind`, `Sign out`).
- **Top bar (per page):** page title + subtitle; right: theme toggle (☾/☀), `View site ↗` (secondary), `Publish changes` (primary).

### 4.3 Overview (designed)

- Title `Overview`; subtitle `Good evening, Aravind. Everything here updates your public site.` (time-of-day greeting).
- **Stat cards (4):** Skills listed `14` · Media items `5` · New messages `3` · Last published `Today`.
- **Profile & hero** card: photo circle + `Replace photo` (secondary) + `Remove` (text button); `Greeting` input ("Hi, I'm Aravind."); `Tagline` input ("I build with code & tell stories."); checkbox row `Show "Open to developer roles" badge`.
- **Skills** card: input `Add a skill, e.g. Docker` + `Add` button; removable tags (× each): Node.js, Express, Bun.js, JavaScript, HTML, CSS, jQuery, SQL, PostgreSQL, MongoDB, GitHub Actions, ChatGPT, Claude, Gemini.
- **Media library** card: segmented filter All · Images · Videos; drop zone (`↑ Drop images or videos` / `or browse files`, dashed); tiles with type badge (`Image` blue / `Video` ember) and filename: portrait-hero.jpg, science-ep-latest.mp4, stage-acting.jpg, ad-reel.mp4, photography-01.jpg.
- **Experience** card: `+ Add entry`; table ROLE · COMPANY · PERIOD · STATUS:
  - Software Developer · RealSoft (formerly Coral Business Solution) · 2.8 yrs · ● Live
  - Independent builder · Node.js & AI projects · Ongoing · ● Live
- **Built as (decisions, M11):**
  - Tagline is two fields, `Developer tagline` and `Creator tagline` (each side's hero headline, Q7).
  - No Save button: text fields save when you leave them (or press Enter), the checkbox on click; a short `Saved` note appears by the card title. The badge label uses the saved badge text.
  - A skill added here is a Developer skill in scrolling row 1 (group/card set on the Skills page).
  - `Last published`: `Today` · `Yesterday` · `5 Dec` · `Never`. Experience PERIOD: years from the start date (`2.8 yrs`), `Ongoing` for a current job without dates.
  - Media card shows the 9 newest files; `+ Add entry` opens the Experience page.
  - Toasts (not designed): `Publishing started. Your site updates in about a minute.` · `Publishing failed: the site host did not accept the rebuild. Try again.` · errors show the API's message.

### 4.4 Screens to build (not designed: proposed from public content, same components)

| Screen           | Fields / UI                                                                                                                                                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile & hero   | photo, name, greeting, per-persona tagline, per-persona rotating roles (list editor), per-persona lead text, CTA labels, per-persona stats (value, suffix, label, auto-source), open-to-roles badge, contact email, social links |
| About            | per persona: eyebrow, heading, paragraphs (2), dev terminal commands (command + output lines), creator channel/blog cards, "Now singing" (pick a song work + audio), passions (name + description)                               |
| Experience       | list with drag-to-reorder; per persona; entry form: role, org, org note, meta, start/end month, current?, badge, summary, highlights (title + text, repeatable), status (draft/live)                                             |
| Skills           | per persona: categories (tabs) with intro text; skills with name, description, category, marquee row, featured card?, order                                                                                                      |
| Projects         | dev projects: title, slug, summary, tech tags, links (repo/live), cover image, featured, status (public section not designed)                                                                                                    |
| Creative & media | works: type (ad/reel/short film/AI film/song), title, meta, video/poster/audio media or external URL, placeholder gradient, order; compare showcase (before/after images, copy)                                                  |
| Media library    | full-page version of the Overview card: upload (drag-drop, progress), filter, search, alt text edit, usage, delete (confirm)                                                                                                     |
| Messages         | inbox table (name, email, reason, side, date, status new/read/archived), detail drawer, mark read, archive, delete, reply-by-email link                                                                                          |
| Settings         | site title, meta description, OG image, default theme, default persona, section visibility toggles, change password, sign out of all sessions                                                                                    |

**States to add everywhere:** loading skeletons, empty states ("No messages yet"), inline field errors,
save toast (success/error), unsaved-changes guard, confirm modal for deletes.

**Built as (decisions, M12–M14):**

- Every card is its own form with `Discard` / `Save changes` (shown active once something changed); success toast `Saved.`.
  Per-side pages use the `</> Developer` / `✦ Creator` switch, kept in the URL (`?view=creator`).
- Leaving a page or switching sides with unsaved changes asks `Leave without saving?` / `Your changes on this page haven't been saved.` / `Leave page`.
- Lists are edited in place, dragged by a grip handle to reorder (saved at once), and deleted after `Delete this {item}?`.
  Long lists (skills, projects, works) show one line per item with an `Edit` toggle.
- File fields: preview, `Upload image|video|audio` / `Replace`, `Choose from library`, `Remove`.
- Media library page (`/media-library`, linked from the Overview card title and Creative & media): filter All · Images · Videos · Audio,
  search by file name, `Load more`, details dialog with alt text; deleting a file the site uses lists where instead.
- Messages: filter All · New · Read · Archived; opening a new message marks it read; drawer actions `Reply by email` (mailto),
  `Mark as unread`, `Archive` / `Move to inbox`, `Delete`. Reason and side use the contact form's chip labels (§3.7).
- Settings: Site (title, search description, share image, footer, theme and side on first visit), Sections (show/hide per side),
  Password (current, new twice, 12+ characters, option to sign out other browsers), `Sign out everywhere else`.
- Loading: grey pulsing placeholders (no pulse with reduced motion). A page whose data can't load shows `This page couldn't load` + `Try again` inside the shell.

---

## 5. Reusable components

| Component                            | Variants                                                                                                                                                               | States                                                                                                                                       |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Button**                           | primary (dark: pale-blue gradient + glow; light-dev: blue; light-creator: ink), secondary (surface + hairline), ghost/text, icon (square 40/48 px), destructive (est.) | hover (glow/lift), active (scale .98), focus-visible (2 px accent ring, 2 px offset), disabled (40 % opacity), loading (spinner, label kept) |
| **Link**                             | inline accent, underlined (sign-in), nav link                                                                                                                          | hover, focus                                                                                                                                 |
| **Persona toggle**                   | 2-segment pill with sliding thumb                                                                                                                                      | selected, hover, focus                                                                                                                       |
| **Theme toggle**                     | icon button sun/moon                                                                                                                                                   | —                                                                                                                                            |
| **Chip / Pill**                      | marquee chip (large), tool chip (tinted), filter chip, select chip (single-select, contact), passion chip, terminal command chip (mono, r 10)                          | default, hover, selected (accent outline + tint / ink-deep fill), focus                                                                      |
| **Tag** (admin)                      | removable (×), read-only                                                                                                                                               | hover on ×                                                                                                                                   |
| **Badge**                            | type badge on media (dark translucent), status (● Live green), count badge (accent circle), journey badge (accent tint), media type (Image blue / Video ember)         | —                                                                                                                                            |
| **Segmented control / Tabs**         | admin filter (All/Images/Videos), gallery filter, skill tabs                                                                                                           | selected, hover, focus; arrow-key navigation                                                                                                 |
| **Card**                             | glass card, stat strip cell, timeline card (expandable), sub-card/tile, media card (thumb + body), link card with icon tile, admin panel card                          | hover lift, expanded (accent border)                                                                                                         |
| **Input**                            | text, email, password, textarea (resizable), search/add-input with inline button                                                                                       | default, focus (accent ring), filled, error, disabled                                                                                        |
| **Checkbox**                         | square, accent fill                                                                                                                                                    | checked, focus                                                                                                                               |
| **Range slider**                     | accent fill + round thumb                                                                                                                                              | drag, focus                                                                                                                                  |
| **Drop zone**                        | dashed card with upload icon                                                                                                                                           | drag-over, uploading (progress), error                                                                                                       |
| **Table**                            | admin data table with uppercase small-caps header                                                                                                                      | row hover; mobile → stacked                                                                                                                  |
| **Nav bar**                          | desktop / mobile (menu button)                                                                                                                                         | scrolled (blur), progress                                                                                                                    |
| **Sidebar**                          | admin nav with group label + count badges + user card                                                                                                                  | active item                                                                                                                                  |
| **Timeline**                         | rail + dots (filled/hollow)                                                                                                                                            | drawing                                                                                                                                      |
| **Marquee**                          | 2 rows opposite directions                                                                                                                                             | paused on hover                                                                                                                              |
| **Terminal widget**                  | —                                                                                                                                                                      | typing, idle cursor                                                                                                                          |
| **Audio player (Now singing)**       | compact                                                                                                                                                                | playing / paused, progress                                                                                                                   |
| **Compare slider**                   | before/after                                                                                                                                                           | dragging                                                                                                                                     |
| **Stat**                             | number + suffix + label                                                                                                                                                | count-up                                                                                                                                     |
| **Avatar / Photo**                   | ring + glow (public), gradient circle (admin)                                                                                                                          | placeholder                                                                                                                                  |
| **Modal / Dialog**                   | confirm delete, video lightbox                                                                                                                                         | **not designed**                                                                                                                             |
| **Toast**                            | success / error / info                                                                                                                                                 | **not designed**                                                                                                                             |
| **Skeleton / Spinner / Empty state** | —                                                                                                                                                                      | **not designed**                                                                                                                             |
| **Mobile menu sheet**                | —                                                                                                                                                                      | **not designed**                                                                                                                             |

---

## 6. Gaps & questions

**Colour / theming**

1. **Persona accent vs moodboard.** Moodboard says _Ember `#F4B36A` = creative side only_, but the Creator view uses **violet `#6E3FD6`** and almost no Ember. Is violet the official Creator accent (and Ember only for small creative touches like the "Photography" chip / "Video" badge)?
2. **Two of four theme × persona combinations are missing**: dark + Creator and light + Developer. OK to use violet `#8B6CFF` (est.) for dark Creator and the admin blue `#3455E0` for light Developer?
3. Error / warning / danger colours are not in the design (proposed `#FF6B6B` dark / `#D93A3A` light).
4. Is the theme default always dark, or should it follow the visitor's OS (`prefers-color-scheme`) on first visit?

**Content / structure** 5. **No projects section in the Developer view**, yet the hero says `[N]+ Node.js projects`, the CTA says "Explore my dev work", and the admin has a "Projects" page. Should I add a "Projects" section (mirroring the Creator "Selected work" layout) to the Developer view? 6. Only the Backend skill tab, the AI-video toolkit tab, the `whoami` terminal output, the "Singing" passion description and the expanded "Independent builder" content are designed. OK to fill the others with the same layouts and content you'll enter in the admin? 7. **Admin tagline** shows one field ("I build with code & tell stories.") but the public site has a tagline per persona. Plan: separate Developer/Creator fields. OK? 8. **"Open to developer roles" badge** has an admin toggle but never appears on the public site. Where should it show (e.g. a small pill above the hero name)? 9. Should the persona be shareable/indexable as its own URL (`/` = Developer, `/creator` = Creator), or a client-only switch on one page? (Recommendation in PLAN.md: two static routes, instant client switch.) 10. Gallery: how should a work play: open in a lightbox (self-hosted video / YouTube / Instagram embed) or link out? 11. The "Now singing" player: self-hosted audio file, or a BandLab/YouTube link? 12. Contact message placeholder: does it change by _reason_ too (job vs freelance) or only by _side_?

**Admin** 13. **Only "Sign in" and "Overview" are designed.** OK to build the other 8 screens from the same components (tables, cards, inputs) per §4.4? 14. **"Publish changes" vs "Changes go live instantly".** The dashboard has a Publish button and "Last published", but the sign-in copy says changes go live instantly. Which model do you want: (a) save then **Publish** (rebuild the static site, ~1 min), or (b) every save is live immediately (server-rendered site)? 15. "Forgot password?": needs an email provider (e.g. Resend) to send reset links. Add one, or replace it with a CLI/seed-script reset for the single admin? 16. Admin mobile/tablet views and sign-in mobile are not designed. Is the admin desktop-first (with a basic responsive drawer)? 17. Should contact-form submissions also email you (notification), or only appear in Messages?

**Design inconsistencies spotted** 18. Admin Overview media grid: the 6th tile (`photography-01.jpg`) renders as a giant full-width tile, which looks like a layout bug in the mock. I'll keep uniform tiles in a wrapping grid. Also "Media items 5" while 5 tiles + 1 are shown. 19. Light-mode admin uses the **blue** accent while the light public site (Creator) uses **violet**. I'm assuming the admin always uses the Developer/blue accent. Correct? 20. Desktop page breaks in the PDFs crop the top of the Contact card and the gallery's second row; I've reconstructed them from the mobile frames. 21. Real values for placeholders (`[N]`, `[START MONTH YEAR]`, `[YOUR EMAIL]`, channel/blog names, brand names, song title) will be entered via the admin. Seed data will keep the bracketed placeholders. 22. Fonts: Manrope + Inter are confirmed; the terminal monospace is my guess (JetBrains Mono). OK?
