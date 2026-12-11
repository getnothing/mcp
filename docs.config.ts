import type { DocsConfig } from '@getnothing/docs';

export default {
  project: 'mcp',
  title: 'nothing mcp',
  tagline: 'An MCP server that gives coding agents the components, tokens, themes and icons of nothing ui.',
  repo: 'getnothing/mcp',
  version: { from: 'package.json' },
  contentDir: 'docs/site',
  home: {
    install: 'npx -y @getnothing/mcp',
    actions: [
      { label: 'Get started', href: '/getting-started/' },
      { label: 'Tools', href: '/tools/', variant: 'secondary' },
    ],
    demo: 'docs/site/_demo.tsx',
    features: [
      {
        title: 'Eleven tools',
        description:
          'Components, themes, design tokens and icons, from search_components to generate_theme. Pick one to replay an exchange.',
        icon: 'wrench',
      },
      {
        title: 'Typed inputs',
        description:
          'Each tool carries a title, a description and a zod input schema. Open Schema for the argument names, types and limits the server validates.',
        icon: 'brackets-curly',
      },
      {
        title: 'Agent transcript',
        description:
          "An example question, the tool call with its real arguments, and a result shaped like the handler's JSON, trimmed where it shows …",
        icon: 'chats',
      },
      {
        title: 'Read-only',
        description:
          'Every tool is annotated read-only and non-destructive: nothing is written to disk, no shell. The server speaks MCP over stdio.',
        icon: 'lock',
      },
      {
        title: 'Token-lean',
        description:
          'Compact JSON, summaries first, source only on demand: get_component for button answers in under 4 KB.',
        icon: 'feather',
      },
      {
        title: 'Two runtime dependencies',
        description:
          '@modelcontextprotocol/sdk and zod. Registry responses are cached in memory for the life of the process.',
        icon: 'package',
      },
    ],
    specs: [
      { label: 'Tools', value: '11' },
      { label: 'Resources', value: '2' },
      { label: 'Options', value: '3' },
      { label: 'Runtime dependencies', value: '2' },
      { label: 'Transport', value: 'stdio' },
      { label: 'Licence', value: 'MIT' },
    ],
  },
  nav: [
    { label: 'Docs', href: '/getting-started/' },
    { label: 'Tools', href: '/tools/' },
  ],
  changelog: 'CHANGELOG.md',
} satisfies DocsConfig;
