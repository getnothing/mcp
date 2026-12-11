# @getnothing/mcp

## 0.2.1

### Patch Changes

- 766384f: The default registry is now `https://ui.getnothing.dev/`; the old `getnothing.github.io/ui/` address still redirects.

## 0.2.0

### Minor Changes

- 2a96b04: Require Node 26 or later, the current LTS (`engines.node` `>=26`).

## 0.1.0

### Minor Changes

- First release: a read-only MCP server (stdio) for nothing ui with eleven tools (`search_components`, `get_component`,
  `get_component_examples`, `get_component_source`, `get_component_dependencies`, `list_themes`, `get_theme`,
  `get_design_tokens`, `search_icons`, `get_icon`, `generate_theme`) and the `llms.txt` / `llms-full.txt` resources.
  The registry location is configurable with `--registry <url|dir>` or `NOTHING_REGISTRY`.
