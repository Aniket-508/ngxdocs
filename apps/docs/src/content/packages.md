---
title: Packages and parity
description: The publishable ngxdocs package architecture and its measured Fumadocs parity status.
section: Overview
sectionOrder: 1
order: 4
badge: New
---

ngxdocs is organized as publishable Nx libraries. The docs application consumes the same public entry points that downstream Analog applications use.

## Package graph

| Package                        | Responsibility                                                         |
| ------------------------------ | ---------------------------------------------------------------------- |
| `@ngxdocs/api-docs`            | Shared JSON Schema utilities and Angular schema rendering              |
| `@ngxdocs/asyncapi`            | AsyncAPI 2/3 sources and interactive event API reference               |
| `@ngxdocs/content-collections` | Generated Content Collections adapter and source normalization         |
| `ngxdocs-core`                 | Sources, page trees, configuration, breadcrumbs, and static parameters |
| `@ngxdocs/content`             | Analog content adapter, collections, and frontmatter validation        |
| `ngxdocs-docgen`               | Remark document generators and code transforms                         |
| `@ngxdocs/graphql`             | GraphQL SDL sources, schema reference, and HTTP playground             |
| `@ngxdocs/language`            | Typed shared language packs                                            |
| `@ngxdocs/local-content`       | Cached local sources, invalidation, chokidar, and Vite integration     |
| `@ngxdocs/local-md`            | Standalone local Markdown and MDX source                               |
| `@ngxdocs/mdx-remote`          | Remote fetch, ETag cache, compiler, and Angular renderer               |
| `@ngxdocs/schema-form`         | Path-aware state engine and Angular JSON Schema forms                  |
| `@ngxdocs/shadcn`              | Copy-owned Angular registry and manual installation generation         |
| `@ngxdocs/shared`              | Shared filesystem and package build utilities                          |
| `@ngxdocs/tailwind`            | Tailwind 4 semantic theme and typography plugin                        |
| `@ngxdocs/tsconfig`            | Strict TypeScript presets for Analog, Angular libraries, and Node      |
| `@ngxdocs/vite`                | Analog/Vite SSR config, sitemap, LLM output, and link validation       |
| `@ngxdocs/vite-data`           | Typed virtual data modules with watch invalidation                     |
| `ngxdocs-search`               | Static and remote search client contracts                              |
| `ngxdocs-typescript`           | Compiler API documentation generator and Angular type tables           |
| `ngxdocs-ui`                   | Angular layouts, navigation, search dialog, and content components     |
| `ngxdocs-mdx`                  | Build-time Markdown extensions and presets                             |
| `ngxdocs-openapi`              | OpenAPI pages, request samples, and interactive reference UI           |
| `@ngxdocs/cli`                 | Initialization, component installation, and project diagnostics        |
| `create-ngxdocs-versions`      | Synchronized dependency catalog for generated applications             |

## Dependency direction

```text
apps/docs
  ├─ @ngxdocs/api-docs
  ├─ @ngxdocs/asyncapi ─ ngxdocs-core + @ngxdocs/api-docs
  ├─ @ngxdocs/content ── ngxdocs-core
  ├─ @ngxdocs/content-collections ── ngxdocs-core
  │                  └─ ngxdocs-search ── ngxdocs-core
  ├─ @ngxdocs/graphql ── ngxdocs-core + GraphQL.js
  ├─ @ngxdocs/language ─ ngxdocs-core
  ├─ @ngxdocs/local-content ── chokidar + tinyglobby
  ├─ @ngxdocs/local-md ── @ngxdocs/local-content + ngxdocs-core + ngxdocs-mdx
  ├─ @ngxdocs/mdx-remote ── @ngxdocs/local-md
  ├─ @ngxdocs/schema-form ── Angular reactive forms
  ├─ @ngxdocs/shadcn ── @ngxdocs/cli registry commands
  ├─ @ngxdocs/tailwind ── Tailwind CSS 4 plugin API
  ├─ @ngxdocs/vite ── @ngxdocs/shared + @ngxdocs/vite-data
  ├─ ngxdocs-docgen ── unified + TypeScript
  ├─ ngxdocs-typescript ── TypeScript Compiler API
  ├─ ngxdocs-ui ─────── ngxdocs-core + ngxdocs-search
  ├─ ngxdocs-mdx
  ├─ ngxdocs-openapi ── ngxdocs-core + @ngxdocs/api-docs
  └─ create-ngxdocs-versions
```

Packages never import application code. This keeps every library independently buildable and publishable.

## Parity policy

Fumadocs is the product reference, but ngxdocs maps its concepts to Angular rather than copying React APIs. A source loader becomes a typed service and injection token; client contexts become providers and signals; UI exports become standalone components.

The repository-level `PARITY.md` records implemented and missing capabilities. The project does not claim 100% parity until every remaining adapter and tool has an Angular equivalent with tests and a live docs example.
