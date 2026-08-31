---
title: "OG Image Generation"
description: "Generate dynamic social cards for Angular documentation with Satori or Takumi."
lastUpdated: "2026-08-10"
---

Ngxdocs provides renderer-neutral Open Graph templates and two server-side image adapters. Both produce 1200×630 cards from the same title, description, brand, colors, and path.

## Choose a renderer

- `@ngxdocs/base-ui/og` renders the template with Satori and converts its SVG output to PNG with Resvg. Supply at least one TTF, OTF, or WOFF font.
- `@ngxdocs/base-ui/og/takumi` renders PNG or WebP directly. It is the default used by this documentation site.

Both entry points export `generateOgImageResponse()`, `renderOgImage()`, `createOgImageElement()`, and the shared `OgImageOptions` type.

## Metadata

`DocSeo` assigns every documentation page a canonical image URL such as `/api/og/docs/quick-start.webp`. Analog exposes files in `src/server/routes` under `/api` by default. Ngxdocs also emits image type, size, and alt metadata for Open Graph and Twitter cards.

Set `ogImage` in frontmatter to override the generated card for one page:

```yaml
---
title: Deployment
description: Deploy an Ngxdocs site.
ogImage: /img/deployment-card.webp
imageAlt: Ngxdocs deployment providers
---
```

## Static and server deployments

Analog can execute these endpoints at request time on a server deployment. Static deployments add every OG endpoint to `prerender.routes`, so the same dynamic templates become deployable image files during generation.
