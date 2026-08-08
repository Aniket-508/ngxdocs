---
title: Introduction
description: Build fast, beautiful documentation with Angular's application model and Analog's full-stack foundation.
section: Overview
sectionOrder: 1
order: 1
badge: Start here
---

ngxdocs is a documentation framework for Angular applications built on [Analog](https://analogjs.org). It combines a framework-agnostic content model with Angular-native components and a polished default theme.

:::tip
This project targets feature parity with Fumadocs while keeping its public surface idiomatic to Angular: providers, signals, standalone components, and dependency injection.
:::

## Why ngxdocs?

Most documentation stacks assume React. ngxdocs treats Angular as the host platform instead of wrapping a foreign component model.

- **Analog native** — file-based routing, Vite, SSR, and static generation work together.
- **Content first** — your pages become a typed source, page tree, search index, and sitemap.
- **Composable** — use the default layout or consume headless primitives in your own design system.
- **Production ready** — Shiki, themes, keyboard search, `llms.txt`, raw Markdown, and link validation are built in.

## Architecture

The framework is split across three conceptual layers:

| Layer   | Responsibility                                        |
| ------- | ----------------------------------------------------- |
| Content | Load and transform Markdown or custom sources         |
| Core    | Normalize pages, build trees, search, and navigation  |
| UI      | Angular layouts, components, and interactive behavior |

## Where to go next

Start with [Getting started](/docs/getting-started), then read the [Source API](/docs/core-concepts/source-api) to understand the main abstraction.
