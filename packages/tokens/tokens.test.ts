import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const tokensCss = stripComments(read('./tokens.css'));
const themeCss = stripComments(read('./theme.css'));

type Vars = Record<string, string>;

/** Top-level `selector { --x: y; }` blocks of tokens.css (media queries skipped: layout-only). */
function blocks(css: string): { selector: string; vars: Vars }[] {
  const withoutMedia = css.replace(/@media[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const result: { selector: string; vars: Vars }[] = [];
  for (const match of withoutMedia.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const vars: Vars = {};
    for (const decl of (match[2] ?? '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      vars[decl[1]!] = decl[2]!.trim();
    }
    result.push({ selector: (match[1] ?? '').trim().replace(/\s+/g, ' '), vars });
  }
  return result;
}

const all = blocks(tokensCss);

/** The block whose selector list starts with exactly `selector`. */
const find = (selector: string): Vars => {
  const block = all.find((b) => b.selector.split(',')[0]!.trim() === selector);
  if (!block) throw new Error(`No block for ${selector}`);
  return block.vars;
};

const SHARED = ':root';
const darkBlock = all.find((b) => b.selector.replace(/\s/g, '') === ":root,[data-theme='dark']");
if (!darkBlock) throw new Error('No dark block');

const sharedVars = find(SHARED);
const darkVars = darkBlock.vars;
const lightVars = find("[data-theme='light']");
const darkCreatorVars = find("[data-theme='dark'][data-view='creator']");
const lightCreatorVars = find("[data-theme='light'][data-view='creator']");

const darkDeveloper = { ...sharedVars, ...darkVars };
const lightDeveloper = { ...darkDeveloper, ...lightVars };
const darkCreator = { ...darkDeveloper, ...darkCreatorVars };
const lightCreator = { ...lightDeveloper, ...lightCreatorVars };

const combos = { darkDeveloper, lightDeveloper, darkCreator, lightCreator } as const;

// ── colour maths (WCAG 2.x) ────────────────────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
/** Hex colours inside a value (a gradient yields every stop). */
const hexes = (value: string) => value.match(/#[0-9a-fA-F]{3,6}\b/g) ?? [];

describe('tokens.css', () => {
  it('has a shared :root block', () => {
    expect(Object.keys(sharedVars).length).toBeGreaterThan(0);
    expect(sharedVars['--type-display']).toMatch(/Manrope/);
    expect(sharedVars['--type-sans']).toMatch(/Inter/);
  });

  it('uses the moodboard colours for the dark developer view', () => {
    expect(darkDeveloper['--bg']).toBe('#050816');
    expect(darkDeveloper['--surface-orbit']).toBe('#0e1433');
    expect(darkDeveloper['--accent']).toBe('#4f7cff');
    expect(darkDeveloper['--accent-text']).toBe('#9db4ff');
    expect(darkDeveloper['--ember']).toBe('#f4b36a');
  });

  it('defines every theme-dependent variable in the light theme too', () => {
    const darkKeys = Object.keys(darkVars);
    const lightKeys = Object.keys(lightVars);
    expect(lightKeys.sort()).toEqual(darkKeys.sort());
  });

  it('defines the same accent variables for both creator blocks', () => {
    const darkCreatorKeys = Object.keys(darkCreatorVars).sort();
    const lightCreatorKeys = Object.keys(lightCreatorVars).sort();
    expect(lightCreatorKeys).toEqual(darkCreatorKeys);
  });
});

describe('theme.css', () => {
  const referenced = [...new Set([...themeCss.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]!))];

  it.each(Object.entries(combos))('every var() it references is defined (%s)', (_name, vars) => {
    const missing = referenced.filter((name) => !(name in vars));
    expect(missing).toEqual([]);
  });

  it('removes Tailwind default colours so only tokens can be used', () => {
    expect(themeCss).toMatch(/--color-\*:\s*initial/);
  });
});

describe('contrast (WCAG AA, 4.5:1 for text)', () => {
  const pairs: [fg: string, bg: string][] = [
    ['--text', '--bg'],
    ['--text', '--surface'],
    ['--text-muted', '--bg'],
    ['--text-muted', '--surface'],
    ['--text-subtle', '--surface'],
    ['--accent-text', '--bg'],
    ['--accent-text', '--surface'],
    ['--pill-selected-fg', '--pill-selected-bg'],
    ['--btn-primary-fg', '--btn-primary-bg'],
  ];

  for (const [comboName, vars] of Object.entries(combos)) {
    it.each(pairs)(`${comboName}: %s on %s`, (fg, bg) => {
      const fgHex = hexes(vars[fg] ?? '');
      const bgHex = hexes(vars[bg] ?? '');
      expect(fgHex.length, `${fg} has a hex value`).toBeGreaterThan(0);
      expect(bgHex.length, `${bg} has a hex value`).toBeGreaterThan(0);
      for (const f of fgHex) {
        for (const b of bgHex) {
          expect(contrast(f, b), `${f} on ${b}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
