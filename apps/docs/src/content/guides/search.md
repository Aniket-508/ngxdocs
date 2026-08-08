---
title: Search providers
description: Use local, Algolia, Orama Cloud, or Mixedbread search through one typed client contract.
section: Guides
sectionOrder: 4
order: 1
---

The default search is generated from the active content source and runs entirely in the browser. The live route also initializes the Algolia, Orama Cloud, Mixedbread, and localized FlexSearch-compatible adapters.

## Ranking

Results are weighted in this order:

1. Exact title matches
2. Title prefixes and partial title matches
3. Section and description matches
4. Body content matches

## Keyboard interaction

Use the up and down arrow keys to move, Enter to open a result, and Escape to close the dialog. Focus returns to normal document flow after navigation.

## Hosted search backends

Every backend implements the same `SearchClient` contract, normalizes results into documentation pages, forwards locale and tag filters, and can be exposed from an Analog API route with `createSearchRequestHandler`.
