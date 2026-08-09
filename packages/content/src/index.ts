import { injectContentFiles } from "@analogjs/content";
import type { ContentFile } from "@analogjs/content";
import { Injectable, makeEnvironmentProviders } from "@angular/core";
import {
  NGX_DOCS_SOURCE,
  createDocsSource,
  createPageTree,
  injectDocsConfig,
} from "ngxdocs-core";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsPage,
  DocsSearchResult,
  DocsSource,
  SidebarNode,
} from "ngxdocs-core";
import { createSearchIndex } from "ngxdocs-search";
import type { SearchIndex } from "ngxdocs-search";

export interface DocsCollectionConfig<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  dir: string;
  basePath?: string;
  /** TypeScript expression used by generated collection declarations. */
  frontmatterType?: string;
  schema?: (value: unknown) => TFrontmatter;
}

export class DocsCollection<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  readonly config: DocsCollectionConfig<TFrontmatter>;

  constructor(config?: DocsCollectionConfig<TFrontmatter>) {
    this.config =
      config ?? ({ dir: "docs" } as DocsCollectionConfig<TFrontmatter>);
  }

  parseFrontmatter(value: unknown): TFrontmatter {
    if (this.config.schema) {
      return this.config.schema(value);
    }
    return validateFrontmatter(value) as TFrontmatter;
  }
}

export function defineDocs<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(config: DocsCollectionConfig<TFrontmatter>): DocsCollection<TFrontmatter> {
  return new DocsCollection(config);
}

export interface DocsMdxCollectionConfig<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> extends DocsCollectionConfig<TFrontmatter> {
  /** Markdown compiler options or a lazy options factory. */
  options?:
    | Record<string, unknown>
    | (() => Record<string, unknown> | Promise<Record<string, unknown>>);
}

export function docsMdxCollection<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(config: DocsMdxCollectionConfig<TFrontmatter>): DocsCollection<TFrontmatter> {
  return defineDocs(config);
}

export interface DocsCollectionGroupConfig<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
  TMeta extends Record<string, unknown> = Record<string, unknown>,
> {
  dir: string;
  docs: Omit<DocsMdxCollectionConfig<TFrontmatter>, "dir">;
  meta: TMeta;
}

export function docsCollection<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
  TMeta extends Record<string, unknown> = Record<string, unknown>,
>(config: DocsCollectionGroupConfig<TFrontmatter, TMeta>) {
  return {
    doc: docsMdxCollection({ dir: config.dir, ...config.docs }),
    index: new DocsCollection<TFrontmatter>(),
    meta: { dir: config.dir, ...config.meta },
  };
}

export function validateFrontmatter(value: unknown): DocsFrontmatter {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("Documentation frontmatter must be an object.");
  }
  const result = value as DocsFrontmatter;
  if (result.title !== undefined && typeof result.title !== "string") {
    throw new TypeError("Frontmatter `title` must be a string.");
  }
  if (result.order !== undefined && typeof result.order !== "number") {
    throw new TypeError("Frontmatter `order` must be a number.");
  }
  return result;
}

export interface ContentTransformContext {
  readonly collection: string;
  readonly index: number;
}

export interface ContentTransformer<TFile> {
  readonly name: string;
  transform(
    file: TFile,
    context: ContentTransformContext
  ): TFile | undefined | Promise<TFile | undefined>;
}

export function createTransformerPipeline<TFile>(
  transformers: readonly ContentTransformer<TFile>[]
): (files: readonly TFile[], collection?: string) => Promise<TFile[]> {
  return async (files, collection = "docs") => {
    const output: TFile[] = [];
    for (let index = 0; index < files.length; index += 1) {
      let current: TFile | undefined = files[index];
      for (const transformer of transformers) {
        if (current === undefined) {
          break;
        }
        current = await transformer.transform(current, { collection, index });
      }
      if (current !== undefined) {
        output.push(current);
      }
    }
    return output;
  };
}

export async function transformDocsCollection<T extends DocsContentFile>(
  collection: DocsCollection,
  files: readonly T[],
  transformers: readonly ContentTransformer<T>[]
): Promise<T[]> {
  return createTransformerPipeline(transformers)(files, collection.config.dir);
}

export function generateCollectionTypes(
  collections: Readonly<Record<string, DocsCollectionConfig>>
): string {
  const names = Object.keys(collections).sort();
  const declarations = names.map((name) => {
    const identifier = `${pascalCase(name)}Collection`;
    const type = collections[name].frontmatterType ?? "DocsFrontmatter";
    return `export type ${identifier}Frontmatter = ${type};\nexport type ${identifier}File = DocsContentFile<${identifier}Frontmatter>;`;
  });
  return `import type { DocsContentFile, DocsFrontmatter } from "ngxdocs-core";\n\n${declarations.join("\n\n")}\n\nexport interface NgxdocsCollections {\n${names.map((name) => `  ${JSON.stringify(name)}: readonly ${pascalCase(name)}CollectionFile[];`).join("\n")}\n}\n`;
}

export interface WatchDocsCollectionsOptions {
  paths: readonly string[];
  onChange(event: {
    type: "add" | "change" | "unlink";
    file: string;
  }): void | Promise<void>;
  debounceMs?: number;
}

export async function watchDocsCollections(
  options: WatchDocsCollectionsOptions
): Promise<{ close(): Promise<void> }> {
  const { watch } = await import("chokidar");
  const watcher = watch([...options.paths], { ignoreInitial: true });
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const notify = (type: "add" | "change" | "unlink", file: string): void => {
    clearTimeout(timers.get(file));
    timers.set(
      file,
      setTimeout(() => {
        timers.delete(file);
        void options.onChange({ file, type });
      }, options.debounceMs ?? 25)
    );
  };
  watcher.on("add", (file) => notify("add", file));
  watcher.on("change", (file) => notify("change", file));
  watcher.on("unlink", (file) => notify("unlink", file));
  return {
    async close() {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
      await watcher.close();
    },
  };
}

function pascalCase(value: string): string {
  const result = value.replaceAll(
    /(^|[^\p{L}\p{N}]+)([\p{L}\p{N}])/gu,
    (_match, _separator, character: string) => character.toUpperCase()
  );
  return /^[0-9]/.test(result) ? `Collection${result}` : result || "Docs";
}

@Injectable()
export class AnalogDocsSource implements DocsSource {
  private readonly config = injectDocsConfig();
  private readonly files = injectContentFiles<DocsFrontmatter>();
  readonly pages: readonly DocsPage[] = createDocsSource(
    this.files as readonly ContentFile<DocsFrontmatter>[],
    {
      localeCodes: this.config.locales?.list.map((locale) => locale.code),
    }
  );
  private readonly tree: readonly SidebarNode[] = createPageTree(this.pages);
  private readonly index: SearchIndex = createSearchIndex(this.pages);

  getPage(slug: string | readonly string[]): DocsPage | undefined {
    const value = Array.isArray(slug) ? slug.join("/") : slug;
    return this.pages.find((page) => page.slug === value);
  }

  getPageTree(): readonly SidebarNode[] {
    return this.tree;
  }

  generateParams(): readonly { slug: string[] }[] {
    return this.pages.map((page) => ({
      slug: page.slug.split("/").filter(Boolean),
    }));
  }

  search(query: string, limit = 8): readonly DocsSearchResult[] {
    return this.index.search(query, { limit });
  }
}

export function provideAnalogDocs() {
  return makeEnvironmentProviders([
    AnalogDocsSource,
    { provide: NGX_DOCS_SOURCE, useExisting: AnalogDocsSource },
  ]);
}
