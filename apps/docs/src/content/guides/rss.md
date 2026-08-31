---
title: "RSS Feed"
description: "Publish a feed of recently updated Ngxdocs documentation pages."
lastUpdated: "2026-08-10"
---

The Ngxdocs Vite integration can generate an RSS 2.0 feed from documentation frontmatter and file modification dates. It emits `/rss.xml` after the static client output is ready.

## Enable the feed

```ts
// vite.config.ts
import { ngxdocs } from "@ngxdocs/vite";

ngxdocs({
  contentDir: new URL("./src/content", import.meta.url).pathname,
  distDir: new URL("./dist/client", import.meta.url).pathname,
  siteName: "Acme Docs",
  siteUrl: "https://docs.example.com",
  rss: {
    docsRootSlug: "quick-start",
    siteDescription: "New and updated Acme documentation.",
  },
});
```

Each feed item includes its canonical documentation URL, title, description, stable GUID, and update date. Non-default locale sources are excluded from the default feed.

The Ngxdocs page metadata helper also adds an RSS discovery link to every rendered document:

```html
<link rel="alternate" type="application/rss+xml" href="/rss.xml" />
```
