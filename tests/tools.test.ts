import type { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { call, connect, hasRegistry } from './helpers.ts';

describe.skipIf(!hasRegistry)('tools against the local registry', () => {
  let client: Client;
  beforeAll(async () => {
    ({ client } = await connect());
  });
  afterAll(async () => {
    await client.close();
  });

  it('lists the eleven tools, all read-only', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      [
        'generate_theme',
        'get_component',
        'get_component_dependencies',
        'get_component_examples',
        'get_component_source',
        'get_design_tokens',
        'get_icon',
        'get_theme',
        'list_themes',
        'search_components',
        'search_icons',
      ].sort(),
    );
    expect(tools.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
  });

  it('search_components ranks and filters by category', async () => {
    const hits = (await call(client, 'search_components', { query: 'button' })).json();
    expect(hits.results[0].slug).toBe('button');
    const forms = (await call(client, 'search_components', { query: '', category: 'forms' })).json();
    expect(forms.results.length).toBeGreaterThan(0);
    expect(forms.results.every((r: { category: string }) => r.category === 'forms')).toBe(true);
    expect((await call(client, 'search_components', { query: 'zzzzqqq' })).json().count).toBe(0);
  });

  it('get_component stays compact and has no source', async () => {
    const answer = await call(client, 'get_component', { slug: 'button' });
    expect(answer.bytes).toBeLessThan(4096);
    const body = answer.json();
    expect(body.install).toBe('npx @getnothing/cli add button');
    expect(body.parts[0].props.map((p: { name: string }) => p.name)).toContain('variant');
    expect(body.examples).toBeGreaterThan(0);
    expect(answer.text).not.toContain('forwardRef');
  });

  it('get_component reports unknown slugs with a hint', async () => {
    const answer = await call(client, 'get_component', { slug: 'buton' });
    expect(answer.isError).toBe(true);
    const traversal = await call(client, 'get_component', { slug: '../index' });
    expect(traversal.isError).toBe(true);
    expect(traversal.text).toMatch(/Invalid/);
  });

  it('get_component_examples returns code', async () => {
    const body = (await call(client, 'get_component_examples', { slug: 'button' })).json();
    expect(body.examples[0].code).toContain('Button');
  });

  it('get_component_source returns the main file by default and a named file on request', async () => {
    const main = (await call(client, 'get_component_source', { slug: 'button' })).json();
    expect(main.path).toBe('components/button/button.tsx');
    expect(main.files.length).toBeGreaterThan(1);
    const css = (await call(client, 'get_component_source', { slug: 'button', file: 'button.css' })).json();
    expect(css.path).toMatch(/button\.css$/);
    expect((await call(client, 'get_component_source', { slug: 'button', file: 'nope.ts' })).isError).toBe(true);
    const util = (await call(client, 'get_component_source', { slug: 'util:cx' })).json();
    expect(util.content).toContain('cx');
  });

  it('get_component_dependencies lists the closure in install order', async () => {
    const body = (await call(client, 'get_component_dependencies', { slug: 'checkbox' })).json();
    const ids: string[] = body.installOrder.map((i: { id: string }) => i.id);
    expect(ids.at(-1)).toBe('checkbox');
    expect(ids.indexOf('primitive:primitive')).toBeLessThan(ids.indexOf('primitive:checkbox'));
    expect(ids.indexOf('primitive:checkbox')).toBeLessThan(ids.indexOf('checkbox'));
    expect(new Set(ids).size).toBe(ids.length);
    expect(Array.isArray(body.npm)).toBe(true);
  });

  it('list_themes and get_theme (css and json)', async () => {
    const { themes } = (await call(client, 'list_themes')).json();
    expect(themes.map((t: { name: string }) => t.name)).toContain('neutral');
    const css = await call(client, 'get_theme', { name: 'editorial' });
    expect(css.text).toContain('[data-nt-theme=');
    const asJson = (await call(client, 'get_theme', { name: 'editorial', format: 'json' })).json();
    expect(asJson.tokens.primary).toBeTruthy();
    expect((await call(client, 'get_theme', { name: '../x' })).isError).toBe(true);
  });

  it('get_design_tokens filters by tier and category', async () => {
    const dflt = (await call(client, 'get_design_tokens')).json();
    expect(dflt.tokens.every((t: { tier: string }) => t.tier === 'foundation')).toBe(true);
    expect(dflt.summary).toBeTruthy();
    const radius = (await call(client, 'get_design_tokens', { tier: 'semantic', category: 'radius' })).json();
    expect(radius.count).toBeGreaterThan(0);
    expect(radius.tokens.every((t: { category: string }) => t.category === 'radius')).toBe(true);
  });

  it('search_icons honours the limit and get_icon returns the import', async () => {
    const found = (await call(client, 'search_icons', { query: 'arrow', limit: 5 })).json();
    expect(found.results).toHaveLength(5);
    expect(found.total).toBeGreaterThan(5);
    expect((await call(client, 'search_icons', { query: 'arrow', limit: 51 })).isError).toBe(true);
    const icon = (await call(client, 'get_icon', { name: 'airplane-in-flight' })).json();
    expect(icon.import).toBe("import { AirplaneInFlightIcon } from '@getnothing/icons';");
    expect(icon.variants).toContain('duotone');
    const missing = await call(client, 'get_icon', { name: 'airplan' });
    expect(missing.isError).toBe(true);
    expect(missing.text).toContain('airplane');
  });

  it('generate_theme emits CSS that only overrides foundation tokens', async () => {
    const body = (
      await call(client, 'generate_theme', { name: 'brand', primary: '#7c3aed', radius: '0.75rem' })
    ).json();
    expect(body.css).toContain('[data-nt-theme="brand"]');
    const tokens = (await call(client, 'get_design_tokens', { tier: 'foundation' })).json();
    const foundation = new Set(tokens.tokens.map((t: { cssVar: string }) => t.cssVar));
    for (const [, variable] of body.css.matchAll(/(--nt-[a-z-]+):/g)) expect(foundation.has(variable)).toBe(true);
    const invalid = await call(client, 'generate_theme', { name: 'brand', primary: 'purple' });
    expect(invalid.isError).toBe(true);
  });

  it('exposes llms.txt and llms-full.txt as resources', async () => {
    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri).sort()).toEqual(['nothing://llms-full.txt', 'nothing://llms.txt']);
    const read = await client.readResource({ uri: 'nothing://llms.txt' });
    expect((read.contents[0] as { text: string }).text).toContain('Nothing UI');
  });
});

describe('missing registry', () => {
  it('reports a readable error instead of crashing', async () => {
    const { client } = await connect('/definitely/not/a/registry');
    const answer = await call(client, 'search_components', { query: 'button' });
    expect(answer.isError).toBe(true);
    expect(answer.text).toMatch(/not found/);
    await client.close();
  });
});
