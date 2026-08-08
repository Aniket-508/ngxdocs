export interface FileCollectionStore<T> {
  list(): readonly T[];
}

export interface MdxStoreData<
  Frontmatter extends Record<string, unknown> = Record<string, unknown>,
> {
  path: string;
  fullPath: string;
  frontmatter: Frontmatter;
  compiled?: { frontmatter: Frontmatter };
  [key: string]: unknown;
}

export interface MetaStoreData<Data extends Record<string, unknown> = Record<string, unknown>> {
  path: string;
  fullPath: string;
  data: Data;
}

export type NgxdocsStaticSourceFile<Page, Meta> =
  | { type: "page"; data: Page; path: string; absolutePath: string }
  | { type: "meta"; data: Meta; path: string; absolutePath: string };

export interface NgxdocsStaticSource<Page, Meta> {
  files: Array<NgxdocsStaticSourceFile<Page, Meta>>;
}

type PageData<T extends MdxStoreData> = T &
  (T["compiled"] extends { frontmatter: infer Frontmatter } ? Frontmatter : T["frontmatter"]);

export function toNgxdocsSource<
  Mdx extends MdxStoreData = MdxStoreData,
  Meta extends MetaStoreData = MetaStoreData,
>(
  mdxStore?: FileCollectionStore<Mdx>,
  metaStore?: FileCollectionStore<Meta>,
): NgxdocsStaticSource<PageData<Mdx>, Meta["data"]> {
  const output: NgxdocsStaticSource<PageData<Mdx>, Meta["data"]> = { files: [] };

  for (const page of mdxStore?.list() ?? []) {
    const frontmatter = page.compiled?.frontmatter ?? page.frontmatter;
    output.files.push({
      type: "page",
      data: { ...page, ...frontmatter } as PageData<Mdx>,
      path: page.path,
      absolutePath: page.fullPath,
    });
  }
  for (const file of metaStore?.list() ?? []) {
    output.files.push({
      type: "meta",
      data: file.data,
      path: file.path,
      absolutePath: file.fullPath,
    });
  }

  return output;
}

/** Compatibility spelling for code migrating directly from @fumadocs/content/runtime. */
export const toFumadocsSource = toNgxdocsSource;

export function docsStore<Mdx extends MdxStoreData, Meta extends MetaStoreData>(
  mdxStore: FileCollectionStore<Mdx>,
  metaStore: FileCollectionStore<Meta>,
) {
  return {
    toNgxdocsSource: () => toNgxdocsSource(mdxStore, metaStore),
    toFumadocsSource: () => toNgxdocsSource(mdxStore, metaStore),
  };
}
