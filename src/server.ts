#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { createServer, SERVER_VERSION } from './create-server.ts';
import { Registry, resolveRegistrySource } from './registry.ts';

const HELP = `nothing-mcp ${SERVER_VERSION}: read-only MCP server (stdio) for nothing ui.

Usage: nothing-mcp [--registry <url|dir>]

  --registry <url|dir>  Registry base URL or local directory (registry/dist/public).
                        Env: NOTHING_REGISTRY. Default: https://getnothing.github.io/ui/
  -h, --help            Show this help.
  -v, --version         Show the version.
`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      registry: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
  if (values.help) return void process.stdout.write(HELP);
  if (values.version) return void process.stdout.write(`${SERVER_VERSION}\n`);

  const registry = new Registry(resolveRegistrySource(values.registry));
  const server = createServer(registry);
  await server.connect(new StdioServerTransport());
  // stdout carries the protocol: diagnostics go to stderr.
  process.stderr.write(`nothing-mcp ${SERVER_VERSION} ready (registry: ${registry.source})\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`nothing-mcp: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
