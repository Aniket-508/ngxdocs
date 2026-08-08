import { existsSync } from "node:fs";
import {
  createAsyncApiSource,
  loadAsyncApiDocument,
  type AsyncApiDocument,
  type AsyncApiSourceOptions,
} from "@ngxdocs/asyncapi";
import { createSource, type DocsContentFile, type DocsSource } from "ngxdocs-core";

export type Awaitable<T> = T | Promise<T>;
export type SchemaRecord = Record<
  string,
  string | AsyncApiDocument | (() => Awaitable<string | AsyncApiDocument>)
>;

export interface LoadedDocument {
  bundled: AsyncApiDocument;
}

export interface AsyncAPIOptions {
  input?: string[] | SchemaRecord;
  disableCache?: boolean;
}

export interface AsyncAPISourceOptions extends AsyncApiSourceOptions {
  baseDir?: string;
  meta?: boolean | { folderStyle?: "folder" | "separator" };
}

export interface AsyncAPIPageProps_Spec {
  document: string;
  payload: { bundled: AsyncApiDocument };
}

export interface AsyncAPIPageProps_Preloaded {
  document: string;
  preloaded: { docs: Record<string, AsyncApiDocument>; proxyUrl?: string };
}

export interface AsyncAPIServer {
  readonly options: AsyncAPIOptions;
  getSchemas(): Promise<Record<string, LoadedDocument>>;
  getSchema(document: string): Promise<LoadedDocument>;
  staticSource(options?: AsyncAPISourceOptions): Promise<DocsSource>;
  dynamicSource(options?: AsyncAPISourceOptions): { files: () => Promise<DocsSource["pages"]> };
  preloadAsyncAPIPage(page: {
    data?: { _asyncapi?: InternalAsyncAPIMeta };
  }): Promise<Pick<AsyncAPIPageProps_Preloaded, "preloaded">>;
  loaderPlugin(): AsyncAPILoaderPlugin;
  _getWatchPaths(): string[];
}

export interface InternalAsyncAPIMeta {
  action?: string;
  deprecated?: boolean;
  preload?: string[];
}

export interface AsyncAPILoaderPlugin {
  readonly name: "ngxdocs:asyncapi";
  annotate(data: InternalAsyncAPIMeta): { action?: string; deprecated?: boolean };
}

export function createAsyncAPI(options: AsyncAPIOptions = {}): AsyncAPIServer {
  const cache = new Map<string, Promise<LoadedDocument>>();
  const input: SchemaRecord = Array.isArray(options.input)
    ? Object.fromEntries(options.input.map((item) => [item, item]))
    : (options.input ?? {});

  async function load(id: string): Promise<LoadedDocument> {
    const source = input[id] ?? id;
    if (!options.disableCache && cache.has(id)) return cache.get(id)!;
    const result = Promise.resolve(typeof source === "function" ? source() : source)
      .then((document) => loadAsyncApiDocument(document))
      .then((bundled) => ({ bundled }));
    if (!options.disableCache) cache.set(id, result);
    return result;
  }

  const server: AsyncAPIServer = {
    options,
    getSchema: load,
    async getSchemas() {
      return Object.fromEntries(
        await Promise.all(Object.keys(input).map(async (id) => [id, await load(id)] as const)),
      );
    },
    async staticSource(sourceOptions = {}) {
      const schemas = await this.getSchemas();
      const files: DocsContentFile[] = [];
      const many = Object.keys(schemas).length > 1;
      for (const [id, schema] of Object.entries(schemas)) {
        const source = createAsyncApiSource(schema.bundled, sourceOptions);
        for (const page of source.pages) {
          files.push({
            filename: `${many ? `${slug(id)}/` : ""}${page.slug}.md`,
            slug: `${many ? `${slug(id)}/` : ""}${page.slug}`,
            content: page.body,
            attributes: { ...page.data },
            toc: page.toc,
          });
        }
      }
      return createSource(files, { basePath: sourceOptions.basePath ?? "/docs/asyncapi" });
    },
    dynamicSource(sourceOptions = {}) {
      return { files: async () => (await this.staticSource(sourceOptions)).pages };
    },
    async preloadAsyncAPIPage(page) {
      const ids = page.data?._asyncapi?.preload ?? [];
      return {
        preloaded: {
          docs: Object.fromEntries(
            await Promise.all(ids.map(async (id) => [id, (await load(id)).bundled] as const)),
          ),
        },
      };
    },
    loaderPlugin: asyncapiPlugin,
    _getWatchPaths() {
      return Object.keys(input).filter((item) => !URL.canParse(item) && existsSync(item));
    },
  };
  return server;
}

export function asyncapiPlugin(): AsyncAPILoaderPlugin {
  return {
    name: "ngxdocs:asyncapi",
    annotate: ({ action, deprecated }) => ({ action, deprecated }),
  };
}

function slug(value: string): string {
  return value
    .replaceAll("\\", "/")
    .split("/")
    .pop()!
    .replace(/\.(?:ya?ml|json)$/i, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
