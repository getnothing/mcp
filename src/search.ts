import type { RegistryIndexComponent } from './types.ts';

function score(component: RegistryIndexComponent, term: string): number {
  const slug = component.slug.toLowerCase();
  const name = component.name.toLowerCase();
  if (slug === term || name === term) return 100;
  let total = 0;
  if (slug.startsWith(term) || name.startsWith(term)) total += 60;
  else if (slug.includes(term) || name.includes(term)) total += 40;
  if (component.category.toLowerCase().includes(term)) total += 15;
  if (component.description.toLowerCase().includes(term)) total += 10;
  return total;
}

/**
 * Ranks components against a free-text query: exact slug/name, then prefix, substring, category and description
 * matches. Every term must match something; an empty query returns everything in index order.
 */
export function searchComponents(components: RegistryIndexComponent[], query: string): RegistryIndexComponent[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...components];
  const ranked: Array<{ component: RegistryIndexComponent; total: number; order: number }> = [];
  components.forEach((component, order) => {
    let total = 0;
    for (const term of terms) {
      const value = score(component, term);
      if (value === 0) return;
      total += value;
    }
    ranked.push({ component, total, order });
  });
  return ranked.sort((a, b) => b.total - a.total || a.order - b.order).map((entry) => entry.component);
}

export interface IconHit {
  name: string;
  category: string;
  tags: string[];
}

/** Ranks icons by name (exact, prefix, substring) then tags and category. Every term must match. */
export function searchIcons(icons: Array<[string, string, string[]]>, query: string): IconHit[] {
  const terms = query
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (terms.length === 0) return [];
  const ranked: Array<{ hit: IconHit; total: number; order: number }> = [];
  icons.forEach(([name, category, tags], order) => {
    let total = 0;
    for (const term of terms) {
      let value = 0;
      if (name === term) value = 100;
      else if (name.startsWith(term)) value = 60;
      else if (name.includes(term)) value = 40;
      else if (tags.some((tag) => tag === term)) value = 25;
      else if (tags.some((tag) => tag.includes(term))) value = 12;
      else if (category.includes(term)) value = 8;
      if (value === 0) return;
      total += value;
    }
    ranked.push({ hit: { name, category, tags }, total, order });
  });
  return ranked.sort((a, b) => b.total - a.total || a.order - b.order).map((entry) => entry.hit);
}

/** `airplane-in-flight` → `AirplaneInFlightIcon`, the export name of `@getnothing/icons`. */
export function iconComponentName(name: string): string {
  return `${name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')}Icon`;
}
