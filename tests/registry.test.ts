import { createServer as createHttp } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DEFAULT_REGISTRY, Registry, resolveRegistrySource } from '../src/registry.ts';

describe('resolveRegistrySource', () => {
  it('prefers the flag, then the env, then the published site', () => {
    expect(resolveRegistrySource('/a', '/b')).toBe('/a');
    expect(resolveRegistrySource(undefined, '/b')).toBe('/b');
    expect(resolveRegistrySource(undefined, undefined)).toBe(DEFAULT_REGISTRY);
    expect(resolveRegistrySource('', '  ')).toBe(DEFAULT_REGISTRY);
  });

  it('defaults to the nothing ui site on getnothing.dev', () => {
    expect(DEFAULT_REGISTRY).toBe('https://ui.getnothing.dev/');
    expect(new Registry().source).toBe('https://ui.getnothing.dev/');
  });
});

describe('Registry over HTTP', () => {
  let hits = 0;
  let base = '';
  const http = createHttp((request, response) => {
    hits += 1;
    if (request.url === '/ui/r/index.json') {
      response.setHeader('content-type', 'application/json');
      response.end('{"components":[]}');
    } else {
      response.statusCode = 404;
      response.end('no');
    }
  });
  beforeAll(async () => {
    await new Promise<void>((done) => http.listen(0, '127.0.0.1', done));
    base = `http://127.0.0.1:${(http.address() as AddressInfo).port}/ui`;
  });
  afterAll(() => void http.close());

  it('fetches once and caches in memory; accepts a trailing /r', async () => {
    const registry = new Registry(`${base}/r/`);
    await registry.index();
    await registry.index();
    expect(hits).toBe(1);
    await expect(registry.text('r/nope.json')).rejects.toThrow(/HTTP 404/);
  });
});
