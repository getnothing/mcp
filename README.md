<div align="center">
  <img src=".github/logo.svg" width="96" alt="nothing mcp" />
  <h1>nothing mcp</h1>
  <p><strong>Let coding agents use nothing ui instead of rewriting components.</strong></p>
  <p>A read-only MCP server: search components, read their API and sources, pick a theme, find icons.</p>
  <p><a href="https://getnothing.github.io/mcp/">Website</a> · <a href="https://getnothing.github.io/mcp/getting-started/">Docs</a> · <a href="https://getnothing.github.io/mcp/tools/">Tools</a> · <a href="https://getnothing.github.io/mcp/changelog/">Changelog</a></p>

[![Release](https://img.shields.io/github/v/release/getnothing/mcp?color=0e5a85)](https://github.com/getnothing/mcp/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-44474a)](LICENSE)
[![CI](https://github.com/getnothing/mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/mcp/actions/workflows/ci.yml)
[![Built by AI](https://img.shields.io/badge/built%20by-AI%20agents-8ccfe8)](#-built-by-ai)

</div>

<p align="center"><img src=".github/assets/hero.webp" width="860" alt="The nothing mcp docs home: the one-line claude mcp add command, what the server gives an agent, and the Setup and Tools pages in the sidebar" /></p>

> [!NOTE]
> Early development: 0.x. Releases are on the [releases page](https://github.com/getnothing/mcp/releases). Part of
> [getnothing](https://github.com/getnothing).

## 📖 Table of Contents

- [✨ What it is](#-what-it-is)
- [⚙️ How it works](#%EF%B8%8F-how-it-works)
- [💾 Install](#-install)
- [🚀 Usage](#-usage)
- [🔌 Setup per agent](#-setup-per-agent)
- [🎛️ Configuration](#%EF%B8%8F-configuration)
- [🧰 Tools](#-tools)
- [📚 Resources](#-resources)
- [🛠️ Build from source](#%EF%B8%8F-build-from-source)
- [📂 Project layout](#-project-layout)
- [🤖 Built by AI](#-built-by-ai)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [⭐ Star History](#-star-history)

## ✨ What it is

A read-only [Model Context Protocol](https://modelcontextprotocol.io) server that lets coding agents use
[nothing ui](https://github.com/getnothing/ui) instead of re-writing components. An agent can search the components,
read their API, examples and sources, resolve what to install, pick or generate a theme, read the design tokens and
find icons. Part of [getnothing](https://github.com/getnothing).

- **Token-lean**: summaries first, source only on demand. `get_component` for `button` answers in under 4 KB.
- **Read-only**: nothing is written to disk, no shell, no network except fetching the registry.
- **Two runtime dependencies**: `@modelcontextprotocol/sdk` and `zod`. Responses are cached in memory per process.
- Node 22 or newer, stdio transport.

## ⚙️ How it works

A stdio MCP server built on `@modelcontextprotocol/sdk`. It fetches the nothing ui registry (`r/*.json`, themes,
tokens, icons, `llms.txt`) on demand, caches every response in memory for the life of the process, and answers each
tool with compact JSON: summaries first, sources only when asked.

## 💾 Install

Nothing to install: MCP clients start it with `npx -y @getnothing/mcp`. Add it to your agent as shown below.

## 🚀 Usage

```sh
claude mcp add nothing -- npx -y @getnothing/mcp
```

Then ask your agent for what you need, for example "add a settings dialog with nothing ui": it searches the
components, reads the Dialog API and examples, and resolves what to install, instead of writing a dialog from scratch.

## 🔌 Setup per agent

### Claude Code

```sh
claude mcp add nothing -- npx -y @getnothing/mcp
```

### Codex

```sh
codex mcp add nothing -- npx -y @getnothing/mcp
```

or in `~/.codex/config.toml`:

```toml
[mcp_servers.nothing]
command = "npx"
args = ["-y", "@getnothing/mcp"]
```

### Cursor

`.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "nothing": {
      "command": "npx",
      "args": ["-y", "@getnothing/mcp"]
    }
  }
}
```

Any other MCP client: run `npx -y @getnothing/mcp` as a stdio server.

## 🎛️ Configuration

| Option                    | Description                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `--registry <url \| dir>` | Registry base URL, or a local directory (`packages/ui/registry/dist/public`). Wins over the env. |
| `NOTHING_REGISTRY`        | Same, as an environment variable.                                                                |
| default                   | `https://getnothing.github.io/ui/`                                                               |

```sh
npx -y @getnothing/mcp --registry ../ui/registry/dist/public   # a local build
NOTHING_REGISTRY=https://example.com/ui/ npx -y @getnothing/mcp # a mirror
```

The registry layout is `r/index.json`, `r/<slug>.json`, `r/primitive-*.json`, `r/util-*.json`, `r/tokens.json`,
`r/themes/*`, `r/icons.json`, `llms.txt` and `llms-full.txt`.

## 🧰 Tools

All tools are read-only. Answers are compact JSON unless noted; errors come back as tool errors (`isError`) with a hint.

### `search_components`

`query: string`, `category?: foundations | forms | overlays | navigation | data-display | feedback | advanced`.
An empty query lists everything.

```json
{
  "count": 1,
  "results": [
    {
      "slug": "button",
      "name": "Button",
      "category": "foundations",
      "status": "stable",
      "description": "Triggers an action…"
    }
  ]
}
```

### `get_component`

`slug: string`. API summary: no source, no example code.

```json
{
  "slug": "button",
  "name": "Button",
  "category": "foundations",
  "status": "stable",
  "since": "0.1.0",
  "description": "…",
  "whenToUse": ["…"],
  "whenNotToUse": ["…"],
  "parts": [
    {
      "name": "Button",
      "element": "button",
      "description": "…",
      "props": [
        { "name": "variant", "type": "'solid' | 'soft' | …", "default": "'solid'", "description": "Visual weight." }
      ],
      "dataAttributes": ["data-variant: solid | soft | …"]
    }
  ],
  "keyboard": ["Enter: …"],
  "accessibility": { "pattern": "https://www.w3.org/WAI/ARIA/apg/…", "notes": ["…"] },
  "examples": 4,
  "dependencies": { "primitives": ["slot"], "components": [], "npm": [] },
  "import": "import { Button } from '@getnothing/ui';",
  "install": "npx @getnothing/cli add button"
}
```

### `get_component_examples`

`slug: string` → `{ "slug": "button", "examples": [{ "title": "…", "description": "…", "code": "<Button>…</Button>" }] }`

### `get_component_source`

`slug: string` (a component, `primitive:<name>` or `util:<name>`), `file?: string` (path or base name). Without `file`
returns the main `.tsx`. Call it only when you must read or copy the implementation.

```json
{ "slug": "button", "path": "components/button/button.tsx", "type": "component", "content": "…",
  "files": [{ "path": "components/button/button.css", "bytes": 4210 }, …] }
```

### `get_component_dependencies`

`slug: string` → the transitive closure in install order (dependencies first) and the npm packages needed.

```json
{ "slug": "checkbox",
  "installOrder": [{ "id": "util:cx", "type": "util", "files": ["utils/cx.ts"] }, …, { "id": "checkbox", "type": "component", "files": ["…"] }],
  "npm": [], "install": "npx @getnothing/cli add checkbox" }
```

### `list_themes`

No arguments → `{ "themes": [{ "name": "editorial", "label": "Editorial", "description": "…", "overrides": 62 }] }`

### `get_theme`

`name: string`, `format?: 'css' | 'json'` (default `css`). `css` returns plain CSS text (`[data-nt-theme='…'] { … }`),
`json` returns `{ name, label, description, tokens: { "<token>": "<value>" } }`.

### `get_design_tokens`

`tier?: foundation | semantic`, `category?: string` (`color`, `typography`, `spacing`, `radius`, `shadow`, `motion`…).
Without filters: a per-tier/category summary plus the foundation tokens, the ones themes override.

```json
{
  "prefix": "nt",
  "layer": "nothing",
  "total": 160,
  "count": 32,
  "tokens": [
    {
      "cssVar": "--nt-primary",
      "tier": "foundation",
      "category": "color",
      "value": "light-dark(#18181b, #f4f4f5)",
      "description": "Brand / primary action colour."
    }
  ]
}
```

### `search_icons`

`query: string`, `limit?: number` (1 to 50, default 20). Searches name, tags and category of
[`@getnothing/icons`](https://github.com/getnothing/icons).

```json
{ "total": 34, "results": [{ "name": "arrow-right", "component": "ArrowRightIcon", "category": "arrows" }] }
```

### `get_icon`

`name: string` (kebab-case).

```json
{
  "name": "arrow-right",
  "component": "ArrowRightIcon",
  "category": "arrows",
  "tags": ["…"],
  "variants": ["thin", "light", "regular", "bold", "fill", "duotone"],
  "import": "import { ArrowRightIcon } from '@getnothing/icons';",
  "importDirect": "import { ArrowRightIcon } from '@getnothing/icons/icons/arrow-right';",
  "usage": "<ArrowRightIcon variant=\"regular\" title=\"Label\" />"
}
```

### `generate_theme`

Builds a custom theme that overrides foundation tokens only, inside `[data-nt-theme="<name>"]`; semantic tokens derive
from them. Inputs are validated (hex colours, safe CSS lengths and font stacks); contrast problems are reported.

| Argument     | Type                                                                | Notes                                                  |
| ------------ | ------------------------------------------------------------------- | ------------------------------------------------------ |
| `name`       | string                                                              | Required. `^[a-z][a-z0-9-]{0,39}$`                     |
| `primary`    | `#rgb`/`#rrggbb` or `{ light, dark }`                               | Required. `primary-foreground` is derived for contrast |
| `background` | `#rgb`/`#rrggbb` or `{ light, dark }`                               | Optional                                               |
| `foreground` | `#rgb`/`#rrggbb` or `{ light, dark }`                               | Optional                                               |
| `radius`     | `0` or a length (`0.375rem`, `6px`)                                 | Optional                                               |
| `fontFamily` | CSS font stack                                                      | Optional. No `;{}<>\` or unbalanced quotes             |
| `density`    | `compact` (0.85), `default` (1), `comfortable` (1.15) or 0.7 to 1.4 | Optional                                               |

```json
{
  "name": "brand",
  "css": "@layer nothing.theme {\n  [data-nt-theme=\"brand\"] {\n    --nt-primary: #7c3aed;\n    --nt-primary-foreground: #ffffff;\n    --nt-radius: 0.75rem;\n  }\n}\n",
  "usage": "Load the CSS after the nothing ui styles, then set data-nt-theme=\"brand\" on <html> or any container.",
  "notes": ["primary has the same value in light and dark; pass { light, dark } to tune each mode."]
}
```

## 📚 Resources

| URI                       | Content                                             |
| ------------------------- | --------------------------------------------------- |
| `nothing://llms.txt`      | Index of nothing ui for LLMs                        |
| `nothing://llms-full.txt` | Full reference: components, props, theming, install |

## 🛠️ Build from source

This repository is the `packages/mcp` submodule of [getnothing/monorepo](https://github.com/getnothing/monorepo); work
from the monorepo root (Node 26, pnpm 12).

```sh
git clone https://github.com/getnothing/monorepo.git getnothing && cd getnothing
git submodule update --init packages/mcp
pnpm install
pnpm --filter @getnothing/mcp build
pnpm --filter @getnothing/mcp test
```

Tests run every tool through the SDK's in-memory transport against `packages/ui/registry/dist/public` (override with
`NOTHING_TEST_REGISTRY`); the registry-backed suite is skipped when that directory does not exist.

## 📂 Project layout

```text
mcp/
├── src/
│   ├── index.ts, server.ts   stdio entry point and tool registration
│   ├── registry.ts           registry fetching and caching
│   ├── search.ts, format.ts  search and compact answers
│   └── theme.ts              theme generation and contrast checks
└── tests/                    every tool through the SDK's in-memory transport
```

## 🤖 Built by AI

nothing mcp is written by AI coding agents ([Claude Code](https://claude.com/claude-code)) directed and reviewed by the
getnothing maintainer. Every change goes through a pull request, tests and CI.

## 🤝 Contributing

Issues and pull requests are welcome. Commits follow [gitmoji](https://gitmoji.dev) (`✨ add the thing`), one logical
change per pull request, tests included; a change to the package carries a changeset.

## 📄 License

[MIT](LICENSE)

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=getnothing/mcp&type=Date)](https://star-history.com/#getnothing/mcp&Date)
