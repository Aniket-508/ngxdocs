import { createMarkdownPreset, type MarkdownPresetOptions, type MdxPlugin } from "ngxdocs-mdx";

export interface SchemaLike<T = unknown> {
  parse?(value: unknown): T;
  validate?(value: unknown): T;
}

export interface BaseCollection {
  dir: string;
  schema?: SchemaLike;
}

export interface DocCollection extends BaseCollection {
  type: "doc";
  mdxOptions?: MarkdownPresetOptions;
}

export interface MetaCollection extends BaseCollection {
  type: "meta";
}

export interface DocsCollection {
  type: "docs";
  dir: string;
  docs: DocCollection;
  meta: MetaCollection;
}

export type AnyCollection = DocCollection | MetaCollection | DocsCollection;
export interface GlobalConfig {
  mdxOptions?: MarkdownPresetOptions;
  collections?: Record<string, AnyCollection>;
}

export function defineCollections<T extends AnyCollection>(collection: T): T;
export function defineCollections<T extends Record<string, AnyCollection>>(collections: T): T;
export function defineCollections<T>(collections: T): T {
  return Object.freeze(collections);
}

export function defineDocs(
  options: {
    dir?: string;
    docs?: Omit<DocCollection, "type" | "dir">;
    meta?: Omit<MetaCollection, "type" | "dir">;
  } = {},
): DocsCollection {
  const dir = options.dir ?? "content/docs";
  return {
    type: "docs",
    dir,
    docs: { type: "doc", dir, ...options.docs },
    meta: { type: "meta", dir, ...options.meta },
  };
}

export function defineConfig<T extends GlobalConfig>(config: T = {} as T): T {
  return Object.freeze({ ...config });
}

export interface LoadedConfig {
  cwd: string;
  config: GlobalConfig;
  collections: Record<string, AnyCollection>;
}

export function buildConfig(config: GlobalConfig, cwd: string): LoadedConfig {
  return { cwd, config, collections: { ...config.collections } };
}

export function applyMdxPreset(options: MarkdownPresetOptions = {}) {
  return createMarkdownPreset(options);
}

export const frontmatterSchema: SchemaLike<Record<string, unknown>> = {
  parse(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError("Frontmatter must be an object");
    }
    return value as Record<string, unknown>;
  },
};

export const metaSchema = frontmatterSchema;

export function remarkInclude(): MdxPlugin<string> {
  return {
    name: "ngxdocs-remark-include",
    transform(value) {
      return value;
    },
  };
}
