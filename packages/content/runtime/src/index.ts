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

export interface MetaStoreData<
  Data extends Record<string, unknown> = Record<string, unknown>,
> {
  path: string;
  fullPath: string;
  data: Data;
}

export type NgxdocsStaticSourceFile<Page, Meta> =
  | { type: "page"; data: Page; path: string; absolutePath: string }
  | { type: "meta"; data: Meta; path: string; absolutePath: string };

export interface NgxdocsStaticSource<Page, Meta> {
  files: NgxdocsStaticSourceFile<Page, Meta>[];
}

type PageData<T extends MdxStoreData> = T &
  (T["compiled"] extends { frontmatter: infer Frontmatter }
    ? Frontmatter
    : T["frontmatter"]);

export function toNgxdocsSource<
  Mdx extends MdxStoreData = MdxStoreData,
  Meta extends MetaStoreData = MetaStoreData,
>(
  mdxStore?: FileCollectionStore<Mdx>,
  metaStore?: FileCollectionStore<Meta>
): NgxdocsStaticSource<PageData<Mdx>, Meta["data"]> {
  const output: NgxdocsStaticSource<PageData<Mdx>, Meta["data"]> = {
    files: [],
  };

  for (const page of mdxStore?.list() ?? []) {
    const frontmatter = page.compiled?.frontmatter ?? page.frontmatter;
    output.files.push({
      absolutePath: page.fullPath,
      data: { ...page, ...frontmatter } as PageData<Mdx>,
      path: page.path,
      type: "page",
    });
  }
  for (const file of metaStore?.list() ?? []) {
    output.files.push({
      absolutePath: file.fullPath,
      data: file.data,
      path: file.path,
      type: "meta",
    });
  }

  return output;
}

/** Compatibility spelling for code migrating directly from @fumadocs/content/runtime. */
export const toFumadocsSource = toNgxdocsSource;

export function docsStore<Mdx extends MdxStoreData, Meta extends MetaStoreData>(
  mdxStore: FileCollectionStore<Mdx>,
  metaStore: FileCollectionStore<Meta>
) {
  return {
    toFumadocsSource: () => toNgxdocsSource(mdxStore, metaStore),
    toNgxdocsSource: () => toNgxdocsSource(mdxStore, metaStore),
  };
}
