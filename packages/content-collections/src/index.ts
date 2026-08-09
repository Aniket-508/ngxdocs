import { createSource } from "ngxdocs-core";
import type {
  DocsContentFile,
  DocsFrontmatter,
  DocsSource,
  DocsTocItem,
} from "ngxdocs-core";

export interface ContentCollectionMeta {
  filePath: string;
  [key: string]: unknown;
}

export interface BaseDocsData extends Record<string, unknown> {
  _meta: ContentCollectionMeta;
}

export interface BaseMetaData extends Record<string, unknown> {
  _meta: ContentCollectionMeta;
}

export type ContentCollectionVirtualFile<Docs, Meta> =
  | { type: "page"; data: Docs; path: string }
  | { type: "meta"; data: Meta; path: string };

export function createMDXSource<
  Docs extends BaseDocsData,
  Meta extends BaseMetaData,
>(
  allDocs: readonly Docs[],
  allMetas: readonly Meta[]
): { files: ContentCollectionVirtualFile<Docs, Meta>[] } {
  return {
    files: [
      ...allDocs.map((data) => ({
        data,
        path: data._meta.filePath,
        type: "page" as const,
      })),
      ...allMetas.map((data) => ({
        data,
        path: data._meta.filePath,
        type: "meta" as const,
      })),
    ],
  };
}

export interface ContentCollectionDocument<
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  readonly _meta?: {
    readonly filePath?: string;
    readonly path?: string;
    readonly fileName?: string;
  };
  readonly slug?: string;
  readonly content?: string;
  readonly body?: string;
  readonly html?: string;
  readonly toc?: readonly DocsTocItem[];
  readonly frontmatter?: TFrontmatter;
  readonly attributes?: TFrontmatter;
  readonly title?: string;
  readonly description?: string;
  readonly [key: string]: unknown;
}

export interface ContentCollectionsOptions<
  TDocument extends ContentCollectionDocument<TFrontmatter>,
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  basePath?: string;
  localeCodes?: readonly string[];
  fileName?: (document: TDocument, index: number) => string;
  transform?: (
    document: TDocument,
    index: number
  ) => DocsContentFile<TFrontmatter>;
}

export interface NgxdocsCollectionConfiguration<
  TDocument extends ContentCollectionDocument<TFrontmatter>,
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
> {
  readonly name: string;
  readonly options: ContentCollectionsOptions<TDocument, TFrontmatter>;
  transform(
    documents: readonly TDocument[]
  ): readonly DocsContentFile<TFrontmatter>[];
}

export function defineNgxdocsCollection<
  TDocument extends ContentCollectionDocument<TFrontmatter>,
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  name: string,
  options: ContentCollectionsOptions<TDocument, TFrontmatter> = {}
): NgxdocsCollectionConfiguration<TDocument, TFrontmatter> {
  return {
    name,
    options,
    transform: (documents) => adaptContentCollection(documents, options),
  };
}

export function adaptContentCollection<
  TDocument extends ContentCollectionDocument<TFrontmatter>,
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  documents: readonly TDocument[],
  options: ContentCollectionsOptions<TDocument, TFrontmatter> = {}
): DocsContentFile<TFrontmatter>[] {
  return documents.map((document, index) => {
    if (options.transform) {
      return options.transform(document, index);
    }
    const attributes = {
      ...(document.frontmatter ?? document.attributes),
      ...(document.title === undefined ? {} : { title: document.title }),
      ...(document.description === undefined
        ? {}
        : { description: document.description }),
    } as TFrontmatter;
    return {
      attributes,
      content: document.content ?? document.body ?? document.html ?? "",
      filename: resolveDocumentFileName(document, index, options.fileName),
      slug: document.slug,
      toc: document.toc,
    };
  });
}

export function createContentCollectionSource<
  TDocument extends ContentCollectionDocument<TFrontmatter>,
  TFrontmatter extends DocsFrontmatter = DocsFrontmatter,
>(
  documents: readonly TDocument[],
  options: ContentCollectionsOptions<TDocument, TFrontmatter> = {}
): DocsSource {
  return createSource(adaptContentCollection(documents, options), options);
}

function resolveDocumentFileName<TDocument extends ContentCollectionDocument>(
  document: TDocument,
  index: number,
  custom?: (document: TDocument, index: number) => string
): string {
  const value =
    custom?.(document, index) ??
    document._meta?.filePath ??
    document._meta?.path ??
    document._meta?.fileName ??
    document.slug;
  if (!value) {
    throw new TypeError(
      `Content Collections document at index ${index} needs a slug, _meta path, or fileName adapter.`
    );
  }
  return /\.(?:md|mdx)$/.test(value) ? value : `${value}.md`;
}
