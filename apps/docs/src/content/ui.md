---
title: UI
description: "Accessible Angular documentation components and composable layouts."
lastUpdated: "2026-08-09"
---

`ngxdocs-ui` is the rendered layer of the framework. It contains the site header, responsive sidebar, search dialog, table of contents, page actions, feedback, pagination, and reusable authoring components.

## Angular-native components

The package exports standalone Angular components and signal-based APIs. Interactive primitives use Angular CDK and Spartan UI where headless behavior is required, so applications do not need a React compatibility runtime.

## Layouts

The docs, glass, notebook, and flux entry points share the same source and navigation contracts. Choose a layout in configuration or import its shell directly when the app needs custom route composition.

## Styling

Import `ngxdocs-ui/css/spartan.css` to load the structural styles and Spartan variable bridge. The complete shell and every UI component consume the same `--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--accent`, `--border`, `--ring`, and `--radius` contract, so a generated theme can replace the palette without forking components.
