---
title: Configuration
description: Configure branding, navigation, repository links, routing, and theme defaults.
section: Overview
sectionOrder: 1
order: 3
---

Register ngxdocs with the `provideNgxDocs()` provider function. The provider pattern composes naturally with standalone Angular bootstrapping and keeps internal tokens private.

## Options

| Option          | Type                      | Description                                   |
| --------------- | ------------------------- | --------------------------------------------- |
| `name`          | `string`                  | Product name shown in the header and metadata |
| `description`   | `string`                  | Default site and social description           |
| `basePath`      | `string`                  | Base path for documentation routes            |
| `repositoryUrl` | `string`                  | Source repository used by header links        |
| `editPath`      | `string`                  | Content directory used to create edit links   |
| `links`         | `DocsNavLink[]`           | Primary header navigation                     |
| `defaultTheme`  | `light \| dark \| system` | Initial color scheme                          |

## Example

```ts
provideNgxDocs({
  name: "Acme Platform",
  description: "Build on the Acme developer platform.",
  basePath: "/handbook",
  repositoryUrl: "https://github.com/acme/platform",
  editPath: "apps/handbook/src/content",
  defaultTheme: "system",
  links: [
    { label: "Guides", href: "/handbook/guides" },
    { label: "API", href: "/handbook/api" },
  ],
});
```

## Analog content

Markdown processing remains configured through the Analog Vite plugin. ngxdocs consumes its compiled content collection instead of creating a competing loader.

```ts
analog({
  static: true,
  content: {
    highlighter: "shiki",
    shikiOptions: {
      highlight: {
        themes: { light: "github-light", dark: "night-owl" },
      },
    },
  },
});
```
