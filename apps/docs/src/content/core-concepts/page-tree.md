---
title: Page tree
description: Generate ordered sidebar navigation from content metadata.
section: Core concepts
sectionOrder: 2
order: 2
---

The page tree transforms a flat content collection into ordered navigation groups. It is generated once and shared by desktop navigation, mobile drawers, search, and previous/next pagination.

## Frontmatter conventions

```yaml
title: Page tree
label: Navigation tree
section: Core concepts
sectionOrder: 2
order: 2
badge: New
hidden: false
```

Pages first sort by `sectionOrder`, then `order`, then title. Missing values use a stable default so adding unconfigured pages does not break the tree.

## Hidden and draft pages

Set `hidden: true` to remove a page from navigation and search while keeping the content routable. Set `draft: true` to exclude it from the public source entirely.

## Previous and next pages

Pagination uses the same flattened ordering as the sidebar. This avoids the subtle mismatch where the next link points somewhere different from the navigation hierarchy.
