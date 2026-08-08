---
title: Source API
description: Turn content collections into a stable, queryable source of pages and navigation.
section: Core concepts
sectionOrder: 2
order: 1
badge: Core
---

The source is the heart of ngxdocs. It adapts Analog content files into a framework-owned `DocsPage` shape so layouts, search, plugins, and alternative content providers share one contract. Core capabilities are available as tree-shakeable secondary entrypoints such as `ngxdocs-core/source`, `ngxdocs-core/search/server`, `ngxdocs-core/i18n`, and `ngxdocs-core/mdx-plugins/remark-heading`.

## Normalized pages

Every content entry becomes a page with a stable URL, searchable body, table of contents, display metadata, and a reference to the original source.

```ts
export interface DocsPage {
  title: string;
  slug: string;
  url: string;
  section: string;
  order: number;
  body: string;
  toc: readonly DocsTocItem[];
}
```

## Query the source

Inject `DocsSource` from any Angular component or service, or import the loader APIs directly from `ngxdocs-core/source`.

```ts
import { injectDocsSource } from "ngxdocs-core/source/client";

@Component({/* ... */})
export class SearchButton {
  readonly source = injectDocsSource();
  readonly results = computed(() => this.source.search(this.query()));
}
```

## Build-time and server APIs

The same package includes frontmatter parsing, Markdown rendering, heading and TOC transforms, framework routing adapters, locale negotiation, local FlexSearch, remote-provider clients, and Fetch-compatible search endpoints. The provider integrations use small adapter interfaces, so Algolia, Orama Cloud, and Mixedbread SDK clients can be supplied without coupling core to one vendor.

## Adapter boundary

Fumadocs can combine file content with virtual OpenAPI pages and other providers. ngxdocs follows the same architectural principle: the UI consumes normalized pages and does not know where they came from.

:::note
The current adapter reads `injectContentFiles()` from `@analogjs/content`. The pure `createDocsSource()` function is the adapter boundary; additional loaders can produce the same `ContentFile` shape without coupling layouts to their storage.
:::

## Search ranking

The built-in search weights exact and prefix title matches above section names, descriptions, and body text. It runs locally with no server dependency, making it suitable for static deployments.
