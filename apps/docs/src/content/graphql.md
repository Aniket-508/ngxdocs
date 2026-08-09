---
title: GraphQL
description: "Build Angular GraphQL references from SDL and executable operations."
lastUpdated: "2026-08-09"
---

`ngxdocs-graphql` parses GraphQL schema definition language into reference pages for types, fields, arguments, queries, mutations, and subscriptions.

## Reference and playground

The server package prepares schema data, while the Angular UI renders the reference and optional operation playground. Transport configuration stays in the application so authentication can use normal Angular providers and HTTP interceptors.

GraphQL pages can be mixed with Markdown guides and participate in the same sidebar, search, table of contents, and export pipeline.
