---
title: Getting Started
description: Add ngxdocs to an Analog application and publish your first documentation page.
section: Overview
sectionOrder: 1
order: 2
---

## Prerequisites

- Node.js 22+
- pnpm 10+
- An Analog 2 application using Angular 22

## Installation

```bash
pnpm add ngxdocs-core ngxdocs-ui @analogjs/content
```

## Configure the providers

Register the file router, Analog content renderer, and ngxdocs configuration in your application config.

```ts
import { provideContent, withMarkdownRenderer } from "@analogjs/content";
import { provideFileRouter } from "@analogjs/router";
import { provideNgxDocs } from "ngxdocs-core";

export const appConfig: ApplicationConfig = {
  providers: [
    provideFileRouter(),
    provideContent(withMarkdownRenderer()),
    provideNgxDocs({ name: "Acme Docs" }),
  ],
};
```

## Create content

Add Markdown files under `src/content`. Frontmatter controls titles, navigation grouping, ordering, and badges.

```md
---
title: Your first page
description: A concise page description.
section: Guides
order: 1
---

Your content starts here.
```

## Start the app

```bash
pnpm start
```

The example workspace starts on `http://localhost:4400`.

## Build static output

```bash
pnpm build
```

Analog prerenders every content route and emits raw Markdown alongside the HTML. The example output is written to `dist/apps/docs/client`.

:::info
The APIs shown here describe the intended package boundary. During the app-first phase they live directly inside `apps/docs/src/app/docs`, which keeps iteration fast before the libraries are extracted.
:::
