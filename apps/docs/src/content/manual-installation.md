---
title: Manual Installation
description: "Add Ngxdocs to an existing Analog application."
lastUpdated: "2026-08-09"
---

Use manual installation when the documentation is part of an existing Analog application or when you want to own the route and layout files.

## Install the runtime packages

```bash
pnpm add ngxdocs-core ngxdocs-ui @ngxdocs/content @analogjs/content
```

The application also needs Angular Router and the Analog file router, which are already present in a standard Analog project.

## Provide Ngxdocs

Add the content renderer, Analog content adapter, and Ngxdocs configuration to your application providers.

```ts
provideContent(withMarkdownRenderer()),
provideAnalogDocs(),
provideNgxDocs(() => ({
  brand: {
    name: "My docs",
    logoSrc: "/logo.svg",
  },
  search: { type: "local" },
  sidebar: getSidebar(),
})),
```

## Add the styles

Import the Angular-native Tailwind preset and Spartan-compatible Ngxdocs theme from the global application stylesheet:

```css
@import "tailwindcss";
@import "@spartan-ng/brain/hlm-tailwind-preset.css";
@import "ngxdocs-ui/css/spartan.css";
```

Generate the light and dark variables with `ng g @spartan-ng/cli:ui-theme`, or define the Spartan variables manually. See **Theme** for the full contract.

Continue with **Analog** for the route shell and **Configuration** for the available site options.
