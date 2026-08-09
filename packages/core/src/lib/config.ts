import type { EnvironmentProviders, Provider } from "@angular/core";
import {
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from "@angular/core";

import type { SidebarNode } from "./page-tree";

export interface DocsBrandConfig {
  /** Display name in the header */
  name: string;
  /** Path to the logo (svg/png) shown in the header */
  logoSrc: string;
  /** Alt text on the logo image */
  logoAlt?: string;
  /** Route to navigate to when the header logo is clicked. Defaults to `/`. */
  homeLink?: string;
}

export interface DocsLocale {
  /** Locale code, e.g. `en`, `es`, `pt-br` */
  code: string;
  /** Display label in the locale picker */
  label: string;
}

export interface DocsLocalesConfig {
  /**
   * Default locale, served at the unprefixed root (`/`). All other locales
   * are served under `/<code>/`.
   */
  default: string;
  /** Locales the picker offers. The default locale should be included. */
  list: readonly DocsLocale[];
  /**
   * Locales currently in the search index but not necessarily offered to
   * users. Used by Search to recognize indexed locale prefixes and rewrite
   * hit URLs to the reader's active locale. Defaults to the codes in `list`.
   */
  indexed?: readonly string[];
}

export interface DocsLocalSearchConfig {
  type: "local";
  placeholder?: string;
  maxResults?: number;
}

export interface DocsAlgoliaSearchConfig {
  type: "algolia";
  appId: string;
  apiKey: string;
  indexName: string;
}

export type DocsSearchConfig = DocsLocalSearchConfig | DocsAlgoliaSearchConfig;

export interface DocsNavLink {
  label: string;
  /** External URL — renders as a target=_blank anchor */
  href?: string;
  /** Internal route — renders as a routerLink */
  routerLink?: string;
}

export interface DocsFooterColumn {
  title: string;
  items: DocsNavLink[];
}

export interface DocsFooterBrand {
  /** Path to the logo (svg/png) shown in the brand column */
  logoSrc?: string;
  /** Alt text on the logo image */
  logoAlt?: string;
  /** Copyright line, e.g. `© 2026 Analog` */
  copyright?: string;
  /** Extra line below the copyright, e.g. the license */
  tagline?: string;
}

export interface DocsFooterConfig {
  /** Logo/copyright column rendered before the link columns. */
  brand?: DocsFooterBrand;
  columns?: DocsFooterColumn[];
  /** Copyright/license line, rendered below the columns. */
  legalLine?: string;
}

export interface DocsFontsConfig {
  /** CSS font stack used by documentation prose and controls. */
  sans?: string | readonly string[];
  /** CSS font stack used by code and technical tokens. */
  mono?: string | readonly string[];
}

export interface DocsFrontmatterSchema<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  parse(value: unknown): T;
}

export interface DocsFrontmatterConfig {
  /** Add project-specific defaults or derived fields before validation. */
  extend?: (
    base: Readonly<Record<string, unknown>>
  ) => Readonly<Record<string, unknown>>;
  /** Zod-compatible schema used to validate the extended frontmatter. */
  schema?: DocsFrontmatterSchema;
}

export type DocsCommentsConfig =
  | false
  | {
      provider: "giscus";
      repo: `${string}/${string}`;
      repoId: string;
      category: string;
      categoryId: string;
      mapping?:
        | "pathname"
        | "url"
        | "title"
        | "og:title"
        | "specific"
        | "number";
      reactions?: boolean;
      inputPosition?: "top" | "bottom";
      theme?: string;
      lang?: string;
    }
  | {
      provider: "utterances";
      repo: `${string}/${string}`;
      issueTerm?: "pathname" | "url" | "title" | "og:title" | string;
      label?: string;
      theme?: string;
    };

export type DocsAnalyticsConfig =
  | false
  | { provider: "vercel" }
  | { provider: "plausible"; domain: string; scriptUrl?: string }
  | { provider: "umami"; websiteId: string; scriptUrl: string }
  | { provider: "ga4"; measurementId: string }
  | { provider: "posthog"; apiKey: string; apiHost?: string };

export interface DocsAiConfig {
  /** Register read-only documentation tools through the browser WebMCP API. */
  webMcp?: boolean;
  /** Generated agent-readability manifest consumed by WebMCP and MCP clients. */
  manifestUrl?: string;
  /** URL shown by page actions for connecting an external MCP client. */
  mcpUrl?: string;
}

export interface DocsConfig {
  brand: DocsBrandConfig;
  /** Sidebar navigation tree shown on doc pages. */
  sidebar?: SidebarNode[];
  /** Locale picker config. Omit to disable the picker. */
  locales?: DocsLocalesConfig;
  /** Algolia DocSearch config. Omit to disable in-header search. */
  search?: DocsSearchConfig;
  /** Extra links shown in the desktop header nav. */
  headerNav?: DocsNavLink[];
  /** Footer link columns + legal line. */
  footer?: DocsFooterConfig;
  /** Default documentation layout. Individual apps can override it per route. */
  layout?: "docs" | "flux" | "glass" | "notebook";
  /** Show edit/source links when a repository URL and path are available. */
  editLink?: { repository: string; branch?: string; directory?: string };
  /** Optional feedback endpoint rendered by page-level UI. */
  feedback?: { enabled: boolean; endpoint?: string };
  /** Project-specific font stacks applied as CSS variables at runtime. */
  fonts?: DocsFontsConfig;
  /** Extend and validate content frontmatter before a page is rendered. */
  frontmatter?: DocsFrontmatterConfig;
  /** Optional Giscus or Utterances discussion thread rendered below docs pages. */
  comments?: DocsCommentsConfig;
  /** Optional privacy-friendly or product analytics integration. */
  analytics?: DocsAnalyticsConfig;
  /** Agent-readable documentation and browser WebMCP settings. */
  ai?: DocsAiConfig;
  /**
   * Factory that returns the switch-locale callback used by the locale
   * picker. Called inside an injection context (the picker constructor),
   * so the body may use `inject()` — typically
   * `() => injectSwitchLocale()` from `@analogjs/router/i18n`.
   */
  switchLocaleFactory?: () => (code: string) => void;
}

export const NGX_DOCS_CONFIG = new InjectionToken<DocsConfig>(
  "NGX_DOCS_CONFIG"
);

export function provideNgxDocs(
  configOrFactory: DocsConfig | (() => DocsConfig)
): EnvironmentProviders | Provider {
  // Accept a factory so $localize calls inside the config resolve
  // Against translations loaded by provideI18n's app initializer.
  // UseFactory defers evaluation until the token is first injected
  // (a component construction), well after bootstrap.
  return makeEnvironmentProviders([
    typeof configOrFactory === "function"
      ? { provide: NGX_DOCS_CONFIG, useFactory: configOrFactory }
      : { provide: NGX_DOCS_CONFIG, useValue: configOrFactory },
  ]);
}

export function injectDocsConfig(): DocsConfig {
  return inject(NGX_DOCS_CONFIG);
}

export function resolveDocsFrontmatter<T extends Record<string, unknown>>(
  attributes: Readonly<Record<string, unknown>>,
  config?: DocsFrontmatterConfig
): T {
  const extended = config?.extend ? config.extend(attributes) : attributes;
  return (config?.schema ? config.schema.parse(extended) : extended) as T;
}
