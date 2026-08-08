export {
  NGX_DOCS_CONFIG,
  injectDocsConfig,
  provideNgxDocs,
  type DocsAlgoliaSearchConfig,
  type DocsBrandConfig,
  type DocsConfig,
  type DocsFooterBrand,
  type DocsFooterColumn,
  type DocsFooterConfig,
  type DocsLocale,
  type DocsLocalesConfig,
  type DocsLocalSearchConfig,
  type DocsNavLink,
  type DocsSearchConfig,
} from "./lib/config";

export {
  findSidebarIndex,
  flattenSidebar,
  getBreadcrumbs,
  type BreadcrumbItem,
  type FlatSidebarEntry,
  type SidebarBreak,
  type SidebarCategory,
  type SidebarDoc,
  type SidebarNode,
  type SidebarSeparator,
} from "./lib/page-tree";

export {
  NGX_DOCS_SOURCE,
  createDocsSource,
  createPageTree,
  createSource,
  injectDocsSource,
  provideDocsSource,
  type CreateDocsSourceOptions,
  type DocsContentFile,
  type DocsFrontmatter,
  type DocsPage,
  type DocsSearchResult,
  type DocsSource,
  type DocsTocItem,
} from "./lib/source";

export {
  createDisclosureState,
  createNativeFlexSearchIndex,
  createRovingFocusState,
  fetchRepositoryMetadata,
  generateOgImageResponse,
  generateOgSvg,
  repositoryFileUrl,
  type FlexSearchHit,
  type FlexSearchRecord,
  type HeadlessDisclosureState,
  type HeadlessRovingFocusState,
  type NativeFlexSearchIndex,
  type OgImageOptions,
  type RepositoryMetadata,
  type SerializedFlexSearchIndex,
} from "./lib/platform";

export * from "./lib/content";
export * from "./lib/framework";
export * from "./lib/hooks";
export * from "./lib/i18n";
export * from "./lib/mdx-plugins";
export * from "./lib/search";
export * from "./lib/source-compat";
