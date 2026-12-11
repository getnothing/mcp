import type { DocsConfig } from '@getnothing/docs';

export default {
  project: 'mcp',
  title: 'nothing mcp',
  tagline: 'An MCP server that gives coding agents the components, tokens, themes and icons of nothing ui.',
  repo: 'getnothing/mcp',
  version: { from: 'package.json' },
  contentDir: 'docs/site',
  home: false,
  nav: [
    { label: 'Docs', href: '/getting-started/' },
    { label: 'Tools', href: '/tools/' },
  ],
  changelog: 'CHANGELOG.md',
} satisfies DocsConfig;
