import type { DocsPage, DocsSource } from "ngxdocs-core";

export interface EpubConfig {
  /** Book title. */
  title: string;
  /** Author name or names. */
  author?: string | string[];
  /** Book description. */
  description?: string;
  /** Language code, for example `en`. */
  language?: string;
  /** Publisher name. */
  publisher?: string;
  /** Cover image URL, file path, or public-directory path. */
  cover?: string;
  /** Write the generated buffer to this path as well as returning it. */
  outputPath?: string;
  /** Include only pages for which the predicate returns true. */
  includePages?: (page: DocsPage) => boolean;
  /** Exclude pages for which the predicate returns true. */
  excludePages?: (page: DocsPage) => boolean;
  /** Custom EPUB stylesheet. */
  css?: string;
  /** Public directory used to resolve root-relative images. */
  publicDir?: string;
}

export interface EpubExportOptions extends EpubConfig {
  /** Ngxdocs source to export. */
  source: DocsSource;
  /** Return the Markdown source for a page. */
  getMarkdown?: (
    page: DocsPage
  ) => string | undefined | Promise<string | undefined>;
}
