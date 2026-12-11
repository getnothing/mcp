import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import { failure, json, text } from './format.ts';
import { Registry, RegistryError } from './registry.ts';
import { iconComponentName, searchComponents, searchIcons } from './search.ts';
import { generateTheme, themeInput } from './theme.ts';
import type { IconsDocument, ThemeDocument, TokensDocument } from './types.ts';

export const SERVER_NAME = 'nothing';
export const SERVER_VERSION = '0.1.0';

const CATEGORIES = ['foundations', 'forms', 'overlays', 'navigation', 'data-display', 'feedback', 'advanced'] as const;

const INSTRUCTIONS = [
  'nothing ui is a React 19 design system. Prefer its components over writing your own.',
  'Workflow: search_components, then get_component (API summary), get_component_examples, and only if needed',
  'get_component_source. Use get_component_dependencies for the install order, list_themes / get_theme /',
  'generate_theme for theming, search_icons / get_icon for icons. Everything is read-only.',
].join(' ');

type Handler<T> = (args: T) => Promise<CallToolResult>;

/** Turns registry errors into tool errors the agent can read, and lets anything else bubble up. */
function guarded<T>(handler: Handler<T>): Handler<T> {
  return async (args) => {
    try {
      return await handler(args);
    } catch (error) {
      if (error instanceof RegistryError) return failure(error.message);
      throw error;
    }
  };
}

function installCommand(slug: string): string {
  return `npx @getnothing/cli add ${slug}`;
}

export function createServer(registry: Registry = new Registry()): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION }, { instructions: INSTRUCTIONS });
  const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: registry.remote };

  server.registerTool(
    'search_components',
    {
      title: 'Search components',
      description:
        'Find nothing ui components by free text (name, purpose, category). Returns slug, category and a one-line description. Empty query lists all.',
      inputSchema: {
        query: z.string().max(200).describe('Free text, e.g. "modal", "form input", "date".'),
        category: z.enum(CATEGORIES).optional().describe('Restrict to one category.'),
      },
      annotations: readOnly,
    },
    guarded(async ({ query, category }) => {
      const index = await registry.index();
      const pool = category ? index.components.filter((c) => c.category === category) : index.components;
      const results = searchComponents(pool, query).map(({ slug, name, category: cat, status, description }) => ({
        slug,
        name,
        category: cat,
        status,
        description,
      }));
      return json({ count: results.length, results });
    }),
  );

  server.registerTool(
    'get_component',
    {
      title: 'Get component API',
      description:
        'API summary of one component: when to use / not, parts with props, keyboard, accessibility notes, install command. No source code and no example code (see get_component_examples / get_component_source).',
      inputSchema: { slug: z.string().describe('Component slug from search_components, e.g. "button".') },
      annotations: readOnly,
    },
    guarded(async ({ slug }) => {
      const item = await registry.item(slug);
      const meta = item.meta;
      if (!meta)
        throw new RegistryError(`"${slug}" is not a component; use get_component_source for primitives and utils.`);
      return json({
        slug: meta.slug,
        name: meta.name,
        category: meta.category,
        status: meta.status,
        since: meta.since,
        description: meta.description,
        whenToUse: meta.whenToUse,
        whenNotToUse: meta.whenNotToUse,
        parts: meta.parts.map((part) => ({
          name: part.name,
          element: part.element,
          description: part.description,
          props: part.props.map((prop) => ({
            name: prop.name,
            type: prop.type,
            ...(prop.default !== undefined && { default: prop.default }),
            ...(prop.required && { required: true }),
            description: prop.description,
          })),
          ...(part.dataAttributes?.length && {
            dataAttributes: part.dataAttributes.map((a) => `${a.name}: ${a.values}`),
          }),
        })),
        keyboard: meta.accessibility.keyboard.map((k) => `${k.keys}: ${k.description}`),
        accessibility: { pattern: meta.accessibility.pattern, notes: meta.accessibility.notes },
        examples: meta.examples.length,
        dependencies: meta.dependencies,
        import: `import { ${meta.parts.map((p) => p.name).join(', ')} } from '@getnothing/ui';`,
        install: installCommand(meta.slug),
      });
    }),
  );

  server.registerTool(
    'get_component_examples',
    {
      title: 'Get component examples',
      description: 'Copy-pasteable TSX usage examples of one component (title, description, code).',
      inputSchema: { slug: z.string().describe('Component slug.') },
      annotations: readOnly,
    },
    guarded(async ({ slug }) => {
      const item = await registry.item(slug);
      if (!item.meta) throw new RegistryError(`"${slug}" is not a component.`);
      return json({ slug, examples: item.meta.examples });
    }),
  );

  server.registerTool(
    'get_component_source',
    {
      title: 'Get component source',
      description:
        'Source of one file of a component (default: its main .tsx), plus the list of its other files. Also accepts "primitive:<name>" and "util:<name>". Large: call only when you must read or copy the implementation.',
      inputSchema: {
        slug: z.string().describe('Component slug, "primitive:<name>" or "util:<name>".'),
        file: z.string().optional().describe('File path or base name from the file list, e.g. "button.css".'),
      },
      annotations: readOnly,
    },
    guarded(async ({ slug, file }) => {
      const item = await registry.item(slug);
      const files = item.files;
      let target = files[0];
      if (file) {
        target = files.find((f) => f.path === file) ?? files.find((f) => f.path.split('/').pop() === file);
        if (!target)
          throw new RegistryError(`No file "${file}" in ${slug}. Files: ${files.map((f) => f.path).join(', ')}.`);
      } else {
        const stem = item.slug.split(':').pop();
        target =
          files.find((f) => f.path.endsWith(`/${stem}.tsx`)) ?? files.find((f) => f.path.endsWith('.tsx')) ?? files[0];
      }
      if (!target) throw new RegistryError(`${slug} has no files.`);
      return json({
        slug,
        path: target.path,
        type: target.type,
        content: target.content,
        files: files.map((f) => ({ path: f.path, bytes: f.content.length })),
      });
    }),
  );

  server.registerTool(
    'get_component_dependencies',
    {
      title: 'Get component dependencies',
      description:
        'Transitive closure of a component in install order (dependencies first), the files of each item and the npm packages needed.',
      inputSchema: { slug: z.string().describe('Component slug.') },
      annotations: readOnly,
    },
    guarded(async ({ slug }) => {
      const items = await registry.closure(slug);
      const npm = [...new Set(items.flatMap((item) => item.dependencies))].sort();
      return json({
        slug,
        installOrder: items.map((item) => ({
          id: item.slug,
          type: item.type,
          files: item.files.map((f) => f.path),
        })),
        npm,
        install: installCommand(slug),
      });
    }),
  );

  server.registerTool(
    'list_themes',
    {
      title: 'List themes',
      description: 'The built-in themes (name, label, description). Apply one with `data-nt-theme="<name>"`.',
      inputSchema: {},
      annotations: readOnly,
    },
    guarded(async () => {
      const index = await registry.index();
      const themes = await Promise.all(
        index.themes.map(async (name) => {
          const theme = await registry.json<ThemeDocument>(`r/themes/${name}.json`);
          return {
            name: theme.name,
            label: theme.label,
            description: theme.description,
            overrides: Object.keys(theme.tokens).length,
          };
        }),
      );
      return json({ themes });
    }),
  );

  server.registerTool(
    'get_theme',
    {
      title: 'Get theme',
      description: 'One built-in theme, as ready-to-use CSS or as JSON (token name to value).',
      inputSchema: {
        name: z.string().describe('Theme name from list_themes.'),
        format: z.enum(['css', 'json']).default('css').describe('Output format.'),
      },
      annotations: readOnly,
    },
    guarded(async ({ name, format }) => {
      const index = await registry.index();
      if (!index.themes.includes(name)) {
        throw new RegistryError(`Unknown theme "${name}". Available: ${index.themes.join(', ')}.`);
      }
      return format === 'css'
        ? text(await registry.text(`r/themes/${name}.css`))
        : json(await registry.json(`r/themes/${name}.json`));
    }),
  );

  server.registerTool(
    'get_design_tokens',
    {
      title: 'Get design tokens',
      description:
        'Design tokens (CSS custom properties). "foundation" tokens are what themes override; "semantic" tokens derive from them. Without filters returns a summary and the foundation tokens.',
      inputSchema: {
        tier: z.enum(['foundation', 'semantic']).optional().describe('Token tier.'),
        category: z.string().max(40).optional().describe('e.g. color, typography, spacing, radius, shadow, motion.'),
      },
      annotations: readOnly,
    },
    guarded(async ({ tier, category }) => {
      const doc = await registry.json<TokensDocument>('r/tokens.json');
      const summary: Record<string, number> = {};
      for (const t of doc.tokens) summary[`${t.tier}/${t.category}`] = (summary[`${t.tier}/${t.category}`] ?? 0) + 1;
      const wantedTier = tier ?? (category ? undefined : 'foundation');
      const filtered = doc.tokens.filter(
        (t) => (!wantedTier || t.tier === wantedTier) && (!category || t.category === category),
      );
      return json({
        prefix: doc.prefix,
        layer: doc.layer,
        total: doc.tokens.length,
        summary: tier || category ? undefined : summary,
        count: filtered.length,
        tokens: filtered.map((t) => ({
          cssVar: t.cssVar,
          tier: t.tier,
          category: t.category,
          value: t.value,
          description: t.description,
        })),
      });
    }),
  );

  const loadIcons = () => registry.json<IconsDocument>('r/icons.json');

  server.registerTool(
    'search_icons',
    {
      title: 'Search icons',
      description: 'Search the @getnothing/icons set (1,500+ icons, six styles) by name, tag or category.',
      inputSchema: {
        query: z.string().min(1).max(100).describe('e.g. "arrow", "settings", "user".'),
        limit: z.number().int().min(1).max(50).default(20).describe('Max results (≤ 50).'),
      },
      annotations: readOnly,
    },
    guarded(async ({ query, limit }) => {
      const doc = await loadIcons();
      const hits = searchIcons(doc.icons, query);
      return json({
        total: hits.length,
        results: hits
          .slice(0, limit)
          .map((hit) => ({ name: hit.name, component: iconComponentName(hit.name), category: hit.category })),
      });
    }),
  );

  server.registerTool(
    'get_icon',
    {
      title: 'Get icon',
      description: 'One icon: its styles, tags, and the React import line.',
      inputSchema: { name: z.string().min(1).max(100).describe('Icon name in kebab-case, e.g. "arrow-right".') },
      annotations: readOnly,
    },
    guarded(async ({ name }) => {
      const doc = await loadIcons();
      const entry = doc.icons.find(([iconName]) => iconName === name.toLowerCase());
      if (!entry) {
        const near = searchIcons(doc.icons, name)
          .slice(0, 5)
          .map((hit) => hit.name);
        throw new RegistryError(
          `Unknown icon "${name}".${near.length ? ` Did you mean: ${near.join(', ')}?` : ' Use search_icons.'}`,
        );
      }
      const [iconName, category, tags] = entry;
      const component = iconComponentName(iconName);
      return json({
        name: iconName,
        component,
        category,
        tags,
        variants: doc.variants,
        import: `import { ${component} } from '@getnothing/icons';`,
        importDirect: `import { ${component} } from '@getnothing/icons/icons/${iconName}';`,
        usage: `<${component} variant="regular" title="Label" />`,
      });
    }),
  );

  server.registerTool(
    'generate_theme',
    {
      title: 'Generate theme',
      description:
        'Generate a custom theme: CSS that overrides nothing ui foundation tokens inside `[data-nt-theme="<name>"]`. Semantic tokens (borders, surfaces, states) derive from the foundation ones. Inputs are validated; contrast issues are reported in notes.',
      inputSchema: themeInput,
      annotations: { ...readOnly, openWorldHint: false },
    },
    guarded(async (input) => {
      const doc = await registry.json<TokensDocument>('r/tokens.json');
      const foundation = new Set(doc.tokens.filter((t) => t.tier === 'foundation').map((t) => t.name));
      const theme = generateTheme(input);
      const unknown = Object.keys(theme.overrides).filter((token) => !foundation.has(token));
      if (unknown.length) {
        throw new RegistryError(
          `The registry has no foundation token(s): ${unknown.join(', ')}. Update @getnothing/mcp.`,
        );
      }
      return json({
        name: theme.name,
        css: theme.css,
        usage: `Load the CSS after the nothing ui styles, then set data-nt-theme="${theme.name}" on <html> or any container.`,
        notes: theme.notes,
      });
    }),
  );

  for (const [file, title] of [
    ['llms.txt', 'nothing ui llms.txt'],
    ['llms-full.txt', 'nothing ui llms-full.txt'],
  ] as const) {
    server.registerResource(
      file,
      `nothing://${file}`,
      { title, description: `The ${file} reference of nothing ui.`, mimeType: 'text/plain' },
      async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/plain', text: await registry.text(file) }] }),
    );
  }

  return server;
}
