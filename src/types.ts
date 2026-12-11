/** Shapes of the registry documents served under `r/` (see `packages/ui/registry/src/types.ts`). */

export interface PropMeta {
  name: string;
  type: string;
  default?: string;
  required?: boolean;
  description: string;
}

export interface DataAttributeMeta {
  name: string;
  values: string;
  description: string;
}

export interface PartMeta {
  name: string;
  element: string;
  description: string;
  props: PropMeta[];
  dataAttributes?: DataAttributeMeta[];
}

export interface ExampleMeta {
  title: string;
  description?: string;
  code: string;
}

export interface ComponentMeta {
  name: string;
  slug: string;
  category: string;
  status: string;
  since: string;
  description: string;
  whenToUse: string[];
  whenNotToUse: string[];
  parts: PartMeta[];
  examples: ExampleMeta[];
  accessibility: {
    pattern?: string;
    keyboard: Array<{ keys: string; description: string }>;
    notes: string[];
  };
  tokens: Array<{ name: string; description: string }>;
  dependencies: { primitives: string[]; components: string[]; npm: string[] };
}

export interface RegistryFile {
  path: string;
  type: string;
  content: string;
}

export interface RegistryItem {
  type: 'component' | 'primitive' | 'util';
  slug: string;
  name: string;
  version: string;
  meta?: ComponentMeta;
  files: RegistryFile[];
  registryDependencies: string[];
  dependencies: string[];
}

export interface RegistryIndexComponent {
  slug: string;
  name: string;
  category: string;
  status: string;
  since: string;
  description: string;
}

export interface RegistryIndex {
  name: string;
  version: string;
  homepage: string;
  components: RegistryIndexComponent[];
  themes: string[];
  primitives: string[];
}

export interface TokenEntry {
  name: string;
  tier: string;
  category: string;
  value: string;
  description: string;
  cssVar: string;
}

export interface TokensDocument {
  prefix: string;
  layer: string;
  tokens: TokenEntry[];
}

export interface ThemeDocument {
  name: string;
  label: string;
  description: string;
  tokens: Record<string, string>;
}

export interface IconsDocument {
  count: number;
  variants: string[];
  /** `[name, category, tags]` */
  icons: Array<[string, string, string[]]>;
}
