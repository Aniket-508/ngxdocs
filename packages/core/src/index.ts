export {
  NGX_DOCS_CONFIG,
  injectDocsConfig,
  provideNgxDocs,
  resolveDocsFrontmatter,
  type DocsAiConfig,
  type DocsAlgoliaSearchConfig,
  type DocsAnalyticsConfig,
  type DocsBrandConfig,
  type DocsConfig,
  type DocsFontsConfig,
  type DocsFooterBrand,
  type DocsFooterColumn,
  type DocsFooterConfig,
  type DocsFrontmatterConfig,
  type DocsFrontmatterSchema,
  type DocsSeoFrontmatter,
  type DocsLocale,
  type DocsLocalesConfig,
  type DocsLocalSearchConfig,
  type DocsNavLink,
  type DocsSearchConfig,
} from "./lib/config";

export * from "./lib/web-mcp";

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
  createOgImageElement,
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
  type OgImageElement,
  type OgImageElementChild,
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
