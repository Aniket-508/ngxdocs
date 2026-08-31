---
title: Page Conventions
description: "Organize Markdown pages and navigation with meta.json."
lastUpdated: "2026-08-09"
---

Every Markdown or AGX file in `src/content` can be loaded by the docs route. A `meta.json` file controls which pages are visible, their order, and how folders appear in the sidebar.

## Root metadata

Mark a metadata file as a documentation root to make it available in the section switcher.

```json
{
  "root": true,
  "title": "Framework",
  "description": "Get started with Ngxdocs",
  "icon": "lucideBookOpen",
  "order": 0,
  "pages": [
    "---Introduction---",
    { "page": "quick-start", "slug": "", "icon": "lucideRocket" },
    "what-is-ngxdocs",
    "guides"
  ]
}
```

## Folder metadata

Place another `meta.json` inside a folder to create a collapsible group.

```json
{
  "title": "Guides",
  "icon": "lucideBookOpen",
  "defaultOpen": true,
  "pages": ["authoring", "deployment"]
}
```

## Page entries

A string refers to a file or folder relative to the metadata file. Object entries can override the title, description, icon, or public slug. Strings wrapped in three dashes create section labels, and entries prefixed with `!` stay out of navigation.

The same page tree drives the sidebar, search quick links, and previous/next navigation, so changing `meta.json` updates all three.

## SEO frontmatter

Ngxdocs recognizes standard page metadata without requiring a custom schema:

```yaml
---
title: Deploying
description: Deploy an Angular documentation site.
canonical: /docs/deploying
ogImage: /img/deploying.webp
imageAlt: Deployment options
keywords: [Angular, Analog, documentation]
author: Tarkaworks
published: 2026-08-01
lastUpdated: 2026-08-10
noindex: false
---
```

The route uses these fields for the document title, canonical URL, robots directives, Open Graph and Twitter cards, and `TechArticle` structured data. Omit `ogImage` to use the page's generated social card.
