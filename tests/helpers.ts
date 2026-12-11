import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

import { createServer } from '../src/create-server.ts';
import { Registry } from '../src/registry.ts';

function builtRegistry(): string {
  try {
    const pkg = createRequire(import.meta.url).resolve('@getnothing/ui/package.json');
    return resolve(dirname(pkg), 'registry/dist/public');
  } catch {
    return resolve('registry-not-installed');
  }
}

/** The registry built by `@getnothing/ui`. Override with NOTHING_TEST_REGISTRY. */
export const REGISTRY_DIR = resolve(process.env.NOTHING_TEST_REGISTRY ?? builtRegistry());
export const hasRegistry = existsSync(resolve(REGISTRY_DIR, 'r/index.json'));

export async function connect(source: string = REGISTRY_DIR) {
  const server = createServer(new Registry(source));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return { client, server };
}

// oxlint-disable-next-line typescript/no-explicit-any
export type Loose = any;

export interface ToolText {
  text: string;
  isError: boolean;
  bytes: number;
  json: <T = Loose>() => T;
}

export async function call(client: Client, name: string, args: Record<string, unknown> = {}): Promise<ToolText> {
  const result = await client.callTool({ name, arguments: args });
  const first: unknown = Array.isArray(result.content) ? result.content[0] : undefined;
  const text = first && typeof first === 'object' && 'text' in first ? String(first.text) : '';
  return {
    text,
    isError: Boolean(result.isError),
    bytes: Buffer.byteLength(text),
    json: <T = Loose>() => JSON.parse(text) as T,
  };
}
