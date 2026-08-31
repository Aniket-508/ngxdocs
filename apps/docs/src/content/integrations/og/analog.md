---
title: "Analog Route"
description: "Generate Satori Open Graph images from an Analog API route."
lastUpdated: "2026-08-10"
---

The Satori adapter converts the shared Ngxdocs element tree to SVG and rasterizes it with Resvg. It is useful when an existing image design already targets Satori's CSS subset.

## Create the route

Satori requires at least one font buffer:

```ts
// src/server/routes/og/satori/[...slug].get.ts
import { generateOgImageResponse } from "@ngxdocs/base-ui/og";
import { defineEventHandler, getRouterParam } from "h3";

export default defineEventHandler(async (event) => {
  const font = await fetch("https://example.com/inter-bold.woff");

  return generateOgImageResponse({
    title: getRouterParam(event, "slug") ?? "Documentation",
    description: "Angular-native documentation powered by Analog.",
    fonts: [
      {
        name: "Inter",
        data: await font.arrayBuffer(),
        style: "normal",
        weight: 700,
      },
    ],
  });
});
```

The adapter returns a PNG response. To keep generation deterministic, bundle your font with the server application or fetch it from a versioned asset URL and cache the promise at module scope.

With Analog's default API prefix, this route is available at `/api/og/satori/:slug`.
