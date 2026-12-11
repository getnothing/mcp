import { z } from 'zod';

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const hex = z.string().regex(HEX, 'Expected a #rgb or #rrggbb colour.');

/** A colour for both modes (`"#0a84ff"`) or one per mode (`{ light, dark }`). */
const colour = z.union([hex, z.object({ light: hex, dark: hex })]);

export const themeInput = {
  name: z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,39}$/, 'Lowercase letters, digits and dashes, starting with a letter (max 40).')
    .describe('Theme name; becomes the value of `data-nt-theme`.'),
  primary: colour.describe('Brand colour: #rrggbb, or { light, dark }. The on-primary text colour is derived.'),
  background: colour.optional().describe('Page background: #rrggbb, or { light, dark }.'),
  foreground: colour.optional().describe('Text colour: #rrggbb, or { light, dark }.'),
  radius: z
    .string()
    .regex(/^(?:0|\d+(?:\.\d+)?(?:px|rem|em))$/, 'Expected 0 or a length such as 0.375rem or 6px.')
    .optional()
    .describe('Base corner radius, e.g. "0.375rem". Every radius step derives from it.'),
  fontFamily: z
    .string()
    .min(1)
    .max(200)
    .refine((value) => !/[;{}<>\\\n\r]/.test(value), 'Must not contain ; { } < > \\ or line breaks.')
    .refine(
      (value) => (value.match(/"/g)?.length ?? 0) % 2 === 0 && (value.match(/'/g)?.length ?? 0) % 2 === 0,
      'Unbalanced quotes.',
    )
    .optional()
    .describe("CSS font stack for body text, e.g. 'Inter, system-ui, sans-serif'."),
  density: z
    .union([z.enum(['compact', 'default', 'comfortable']), z.number().min(0.7).max(1.4)])
    .optional()
    .describe('Control size and spacing multiplier: compact (0.85), default (1), comfortable (1.15) or a number.'),
};

export type ThemeInput = z.infer<z.ZodObject<typeof themeInput>>;

const DENSITY = { compact: 0.85, default: 1, comfortable: 1.15 } as const;

function expand(value: string): string {
  const lower = value.toLowerCase();
  if (lower.length === 7) return lower;
  return `#${[...lower.slice(1)].map((c) => c + c).join('')}`;
}

function luminance(value: string): number {
  const full = expand(value);
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const c = Number.parseInt(full.slice(start, start + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio between two hex colours. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Near-black or white, whichever reads better on `value`. */
function onColour(value: string): string {
  return contrast(value, '#ffffff') >= contrast(value, '#0a0a0b') ? '#ffffff' : '#0a0a0b';
}

function pair(input: string | { light: string; dark: string }): { light: string; dark: string } {
  return typeof input === 'string'
    ? { light: expand(input), dark: expand(input) }
    : { light: expand(input.light), dark: expand(input.dark) };
}

function lightDark(p: { light: string; dark: string }): string {
  return p.light === p.dark ? p.light : `light-dark(${p.light}, ${p.dark})`;
}

export interface GeneratedTheme {
  name: string;
  css: string;
  overrides: Record<string, string>;
  notes: string[];
}

/** Builds a theme that overrides foundation tokens only; semantic tokens derive from them. */
export function generateTheme(input: ThemeInput): GeneratedTheme {
  const overrides: Record<string, string> = {};
  const notes: string[] = [];

  const primary = pair(input.primary);
  overrides['primary'] = lightDark(primary);
  overrides['primary-foreground'] = lightDark({ light: onColour(primary.light), dark: onColour(primary.dark) });

  const background = input.background ? pair(input.background) : undefined;
  const foreground = input.foreground ? pair(input.foreground) : undefined;
  if (background) overrides['background'] = lightDark(background);
  if (foreground) overrides['foreground'] = lightDark(foreground);

  if (background) {
    for (const mode of ['light', 'dark'] as const) {
      const ratio = contrast(primary[mode], background[mode]);
      if (ratio < 3)
        notes.push(
          `primary on background (${mode}) has a contrast of ${ratio.toFixed(2)}:1; WCAG asks for 3:1 for UI components.`,
        );
    }
  }
  if (background && foreground) {
    for (const mode of ['light', 'dark'] as const) {
      const ratio = contrast(foreground[mode], background[mode]);
      if (ratio < 4.5)
        notes.push(`foreground on background (${mode}) has a contrast of ${ratio.toFixed(2)}:1; WCAG asks for 4.5:1.`);
    }
  }

  if (input.radius !== undefined) overrides['radius'] = input.radius;
  if (input.fontFamily !== undefined) overrides['font-family'] = input.fontFamily;
  if (input.density !== undefined) {
    overrides['density'] = String(typeof input.density === 'number' ? input.density : DENSITY[input.density]);
  }
  if (typeof input.primary === 'string')
    notes.push('primary has the same value in light and dark; pass { light, dark } to tune each mode.');

  const lines = Object.entries(overrides).map(([token, value]) => `    --nt-${token}: ${value};`);
  const css = [`@layer nothing.theme {`, `  [data-nt-theme="${input.name}"] {`, ...lines, `  }`, `}`, ''].join('\n');
  return { name: input.name, css, overrides, notes };
}
