---
title: Component overview
description: Angular-native building blocks for complete documentation layouts.
section: Components
sectionOrder: 3
order: 1
badge: UI
---

ngxdocs UI is composed from standalone Angular components and directives. The default page layout combines them, but each primitive can be used independently.

## Layout primitives

| Primitive     | Purpose                                                 |
| ------------- | ------------------------------------------------------- |
| `DocsHeader`  | Branding, navigation, theme control, and search trigger |
| `DocsSidebar` | Page-tree navigation with active route state            |
| `DocsToc`     | On-page heading navigation                              |
| `DocsPager`   | Previous and next page links                            |
| `DocsSearch`  | Accessible keyboard command palette                     |

## Progressive enhancement

`DocsContentEnhancer` adds behavior after Analog renders Markdown. It creates copy buttons for code blocks, heading permalinks, safe external-link attributes, and interactive tabs.

This keeps the Markdown output useful without JavaScript while providing richer behavior after hydration.

## Headless by design

State and behavior live in services and directives. The visual layer consumes CSS custom properties, so product teams can replace templates without reimplementing content loading, search, or theme persistence.
