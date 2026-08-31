---
title: "Takumi"
description: "Render fast WebP or PNG Open Graph cards from an Analog server route."
lastUpdated: "2026-08-10"
---

Takumi renders the shared Ngxdocs card directly to encoded image bytes. It supports WebP and PNG without a browser or an intermediate SVG rasterization step.

## Create an Analog route

Install `takumi-js`, then add a catch-all server route:

```ts
// src/server/routes/og/[...slug].get.ts
import { generateOgImageResponse } from "@ngxdocs/base-ui/og/takumi";
import { defineEventHandler, getRouterParam } from "h3";

export default defineEventHandler((event) =>
  generateOgImageResponse({
    title: getRouterParam(event, "slug") ?? "Documentation",
    description: "Angular-native documentation powered by Analog.",
    siteName: "Ngxdocs",
    path: "ngxdocs.dev/docs",
    format: "webp",
    quality: 88,
  })
);
```

The response includes the correct `image/webp` content type and revalidation cache headers. Use `format: "png"` when a platform requires PNG.

With Analog's default API prefix, this route is available at `/api/og/:slug`.

## Use a custom template

`createOgImageElement()` returns a renderer-neutral element tree. Pass it to Takumi's `render()` or `ImageResponse` when you need to add custom layers while keeping the Ngxdocs visual foundation.
