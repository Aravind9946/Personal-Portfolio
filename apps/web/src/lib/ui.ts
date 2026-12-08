/** Shared class lists (DESIGN.md §5), so Astro sections and React islands look the same. */
const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-sm t-button transition-[filter,transform,border-color] active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-40';

export const buttonClass = {
  primary: `${buttonBase} h-12 px-6 bg-btn-primary text-btn-fg shadow-btn hover:brightness-105`,
  secondary: `${buttonBase} h-12 px-6 border border-border bg-surface text-text hover:border-border-strong`,
};

/** Glass card with a hairline (dark: glow on hover, light: soft shadow). */
export const cardClass = 'rounded-lg border border-border bg-surface shadow-md';

/** Hover lift (DESIGN.md §1.5): −2 px + one shadow step + brighter border; no movement when reduced. */
export const liftClass =
  'transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-hover motion-reduce:hover:translate-y-0';

/** Nested tile inside a card (experience highlights, skill cards). */
export const tileClass = 'rounded-md border border-border bg-surface-2 p-4 md:p-5';

/** Public chips: pill, hairline, three colours chosen per skill in the Studio. */
export const chipColourClass = {
  normal: 'border-border bg-surface text-text',
  tinted: 'border-accent-tint-border bg-accent-tint text-accent-text',
  warm: 'border-transparent bg-ember-tint text-ember-text',
} as const;

/** Single-select chip (contact form, terminal commands): accent outline + tint when chosen. */
export const selectChipClass =
  'inline-flex items-center justify-center rounded-full border border-border bg-surface px-4 py-2.5 t-chip text-muted transition-colors hover:text-text aria-checked:border-accent-border aria-checked:bg-accent-tint aria-checked:text-text dark:aria-checked:bg-selected';
