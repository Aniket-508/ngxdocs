import {
  createGraphQlSource,
  loadGraphQlSchemaInput,
  type GraphQlOperationKind,
  type GraphQlSchemaInput,
  type GraphQlSourceOptions,
  type GraphQlTypeKind,
} from "@ngxdocs/graphql";
import { createSource, type DocsContentFile, type DocsSource } from "ngxdocs-core";
import type { GraphQLSchema } from "graphql";

export type Awaitable<T> = T | Promise<T>;
export type SchemaRecord = Record<
  string,
  GraphQlSchemaInput | (() => Awaitable<GraphQlSchemaInput>)
>;

export interface LoadedSchema {
  schema: GraphQLSchema;
  sdl: string;
}

export interface GraphQLOptions {
  input?: string[] | SchemaRecord;
  disableCache?: boolean;
}

export interface GraphQLSourceOptions extends GraphQlSourceOptions {
  baseDir?: string;
  baseUrl?: string;
  meta?: boolean | { folderStyle?: "folder" | "separator" };
}

export interface InternalGraphQLMeta {
  kind?: GraphQlOperationKind | GraphQlTypeKind;
  deprecated?: boolean;
}

export interface GraphQLLoaderPlugin {
  readonly name: "ngxdocs:graphql";
  annotate(data: InternalGraphQLMeta): InternalGraphQLMeta;
}

export interface GraphQLPageProps {
  payload: {
    sdl: string;
    links?: { types: Record<string, string>; operations: Record<string, string> };
  };
}

export interface GraphQLServer {
  readonly options: GraphQLOptions;
  getSchemas(): Promise<Record<string, LoadedSchema>>;
  getSchema(document: string): Promise<LoadedSchema>;
  staticSource(options?: GraphQLSourceOptions): Promise<DocsSource>;
  dynamicSource(options?: GraphQLSourceOptions): { files: () => Promise<DocsSource["pages"]> };
  loaderPlugin(): GraphQLLoaderPlugin;
}

export function createGraphQL(options: GraphQLOptions = {}): GraphQLServer {
  const cache = new Map<string, Promise<LoadedSchema>>();
  const input: SchemaRecord = Array.isArray(options.input)
    ? Object.fromEntries(options.input.map((item) => [item, item]))
    : (options.input ?? {});

  async function load(id: string): Promise<LoadedSchema> {
    const source = input[id] ?? id;
    if (!options.disableCache && cache.has(id)) return cache.get(id)!;
    const result = Promise.resolve(typeof source === "function" ? source() : source).then((value) =>
      loadGraphQlSchemaInput(value),
    );
    if (!options.disableCache) cache.set(id, result);
    return result;
  }

  const server: GraphQLServer = {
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
      for (const [id, loaded] of Object.entries(schemas)) {
        const source = createGraphQlSource(loaded.schema, sourceOptions);
        for (const page of source.pages) {
          const pageSlug = `${many ? `${slug(id)}/` : ""}${page.slug}`;
          files.push({
            filename: `${pageSlug}.md`,
            slug: pageSlug,
            content: page.body,
            attributes: { ...page.data },
            toc: page.toc,
          });
        }
      }
      return createSource(files, {
        basePath: sourceOptions.baseUrl ?? sourceOptions.basePath ?? "/docs/graphql",
      });
    },
    dynamicSource(sourceOptions = {}) {
      return { files: async () => (await this.staticSource(sourceOptions)).pages };
    },
    loaderPlugin: graphqlPlugin,
  };
  return server;
}

export function graphqlPlugin(): GraphQLLoaderPlugin {
  return {
    name: "ngxdocs:graphql",
    annotate: (data) => ({ ...data }),
  };
}

function slug(value: string): string {
  return value
    .replaceAll("\\", "/")
    .split("/")
    .pop()!
    .replace(/\.(?:graphqls?|gql|json)$/i, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
