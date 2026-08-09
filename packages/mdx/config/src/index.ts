import { createMarkdownPreset } from "ngxdocs-mdx";
import type { MarkdownPresetOptions, MdxPlugin } from "ngxdocs-mdx";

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
export function defineCollections<T extends Record<string, AnyCollection>>(
  collections: T
): T;
export function defineCollections<T>(collections: T): T {
  return Object.freeze(collections);
}

export function defineDocs(
  options: {
    dir?: string;
    docs?: Omit<DocCollection, "type" | "dir">;
    meta?: Omit<MetaCollection, "type" | "dir">;
  } = {}
): DocsCollection {
  const dir = options.dir ?? "content/docs";
  return {
    dir,
    docs: { dir, type: "doc", ...options.docs },
    meta: { dir, type: "meta", ...options.meta },
    type: "docs",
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
  return { collections: { ...config.collections }, config, cwd };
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
