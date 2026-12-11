import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import type { RegistryIndex, RegistryItem } from './types.ts';

export const DEFAULT_REGISTRY = 'https://getnothing.github.io/ui/';

/** Error whose message is safe and useful to show to the agent. */
export class RegistryError extends Error {}

/** Picks the registry location: `--registry` flag, then `NOTHING_REGISTRY`, then the published site. */
export function resolveRegistrySource(flag?: string, env: string | undefined = process.env.NOTHING_REGISTRY): string {
  return flag?.trim() || env?.trim() || DEFAULT_REGISTRY;
}

/** File name (without directory) of the JSON document of a registry id (`primitive:slot` → `primitive-slot.json`). */
export function itemFileName(id: string): string {
  return `${id.replace(':', '-')}.json`;
}

const ID_PATTERN = /^(?:(?:primitive|util):)?[a-z0-9][a-z0-9-]*$/;

/**
 * Read-only access to a nothing ui registry, either a URL (the published site) or a local directory (the output of
 * `pnpm --filter @getnothing/ui registry`, i.e. `registry/dist/public`). Every document is cached for the lifetime
 * of the process.
 */
export class Registry {
  readonly source: string;
  readonly remote: boolean;
  readonly #base: string;
  readonly #cache = new Map<string, Promise<string>>();

  constructor(source: string = DEFAULT_REGISTRY) {
    this.remote = /^https?:\/\//i.test(source);
    if (this.remote) {
      const url = source.replace(/\/+$/, '').replace(/\/r$/, '');
      this.#base = `${url}/`;
      this.source = this.#base;
    } else {
      const dir = resolve(source).replace(/[\\/]r$/, '');
      this.#base = dir;
      this.source = dir;
    }
  }

  /** Raw text of a document relative to the registry root (`r/index.json`, `llms.txt`…). Cached. */
  text(path: string): Promise<string> {
    let pending = this.#cache.get(path);
    if (!pending) {
      pending = this.#load(path);
      this.#cache.set(path, pending);
      // Do not cache failures: a transient network error must not stick for the whole session.
      pending.catch(() => this.#cache.delete(path));
    }
    return pending;
  }

  async json<T>(path: string): Promise<T> {
    const raw = await this.text(path);
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed as T;
    } catch {
      throw new RegistryError(`Registry document ${path} is not valid JSON (source: ${this.source}).`);
    }
  }

  async #load(path: string): Promise<string> {
    if (this.remote) {
      let response: Response;
      try {
        response = await fetch(new URL(path, this.#base));
      } catch (error) {
        throw new RegistryError(
          `Could not reach the registry at ${this.source}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      if (!response.ok) throw new RegistryError(`Registry document ${path} not found (HTTP ${response.status}).`);
      return response.text();
    }
    try {
      return await readFile(resolve(this.#base, path), 'utf8');
    } catch {
      throw new RegistryError(`Registry document ${path} not found in ${this.#base}.`);
    }
  }

  index(): Promise<RegistryIndex> {
    return this.json<RegistryIndex>('r/index.json');
  }

  /** One installable item by id: a component slug, `primitive:<name>` or `util:<name>`. */
  async item(id: string): Promise<RegistryItem> {
    if (!ID_PATTERN.test(id)) throw new RegistryError(`Invalid registry id "${id}".`);
    try {
      return await this.json<RegistryItem>(`r/${itemFileName(id)}`);
    } catch (error) {
      if (error instanceof RegistryError && !id.includes(':')) {
        const index = await this.index();
        const near = index.components.filter((c) => c.slug.includes(id) || id.includes(c.slug)).map((c) => c.slug);
        const hint = near.length ? ` Did you mean: ${near.join(', ')}?` : ' Use search_components to list them.';
        throw new RegistryError(`Unknown component "${id}".${hint}`);
      }
      throw error;
    }
  }

  /**
   * Transitive registry dependencies of `id`, in install order: every item comes after the items it depends on.
   * Cycles are rejected.
   */
  async closure(id: string): Promise<RegistryItem[]> {
    const done = new Map<string, RegistryItem>();
    const visiting: string[] = [];
    const visit = async (current: string): Promise<void> => {
      if (done.has(current)) return;
      if (visiting.includes(current)) {
        throw new RegistryError(`Circular registry dependency: ${[...visiting, current].join(' -> ')}`);
      }
      visiting.push(current);
      const item = await this.item(current);
      for (const dependency of item.registryDependencies) await visit(dependency);
      visiting.pop();
      done.set(current, item);
    };
    await visit(id);
    return [...done.values()];
  }
}
