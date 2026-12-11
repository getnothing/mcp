import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { contrast, generateTheme, themeInput } from '../src/theme.ts';

const schema = z.object(themeInput);

describe('generateTheme', () => {
  it('scopes foundation overrides to the theme name and derives primary-foreground', () => {
    const theme = generateTheme(
      schema.parse({ name: 'ocean', primary: '#0a84ff', radius: '0.25rem', density: 'compact' }),
    );
    expect(theme.css).toContain('[data-nt-theme="ocean"]');
    expect(theme.css).toContain('--nt-primary: #0a84ff;');
    expect(theme.css).toContain('--nt-primary-foreground:');
    expect(theme.css).toContain('--nt-radius: 0.25rem;');
    expect(theme.css).toContain('--nt-density: 0.85;');
  });

  it('uses light-dark() for per-mode colours and warns on poor contrast', () => {
    const theme = generateTheme(
      schema.parse({
        name: 'x',
        primary: { light: '#123456', dark: '#abcdef' },
        background: '#ffffff',
        foreground: '#cccccc',
      }),
    );
    expect(theme.css).toContain('--nt-primary: light-dark(#123456, #abcdef);');
    expect(theme.notes.join(' ')).toMatch(/foreground on background/);
  });

  it('computes WCAG contrast', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });

  it.each([
    [{ name: 'Bad Name', primary: '#000' }],
    [{ name: 'ok', primary: 'red' }],
    [{ name: 'ok', primary: '#000', radius: '1; color: red' }],
    [{ name: 'ok', primary: '#000', fontFamily: 'Inter; } body { x: y' }],
    [{ name: 'ok', primary: '#000', fontFamily: '"Unclosed' }],
    [{ name: 'ok', primary: '#000', density: 5 }],
  ])('rejects invalid input %#', (input) => {
    expect(schema.safeParse(input).success).toBe(false);
  });
});
