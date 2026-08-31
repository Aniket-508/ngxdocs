---
title: "Theme"
description: "Theme every Ngxdocs surface with Spartan-compatible CSS variables."
lastUpdated: "2026-08-10"
---

Ngxdocs uses Spartan UI's semantic CSS-variable contract. Changing the variables in your global stylesheet updates the documentation shell, navigation, search, prose, code blocks, page actions, feedback, and reusable UI components together.

## Add the theme preset

Import Tailwind, Spartan's Tailwind preset, and the Ngxdocs Spartan bridge in the application's global stylesheet:

```css
@import "tailwindcss";
@import "@spartan-ng/brain/hlm-tailwind-preset.css";
@import "ngxdocs-ui/css/spartan.css";
```

The Ngxdocs preset includes the structural UI styles. Do not import `ngxdocs-ui/style.css` again when using `spartan.css`.

## Generate an Angular theme

Use Spartan's Angular-native theme generator. It writes the complete light and dark variable sets into your application stylesheet.

```bash
ng g @spartan-ng/cli:ui-theme
```

Choose the application, stylesheet, color theme, and radius when prompted. Ngxdocs consumes the generated variables directly.

## Generate a Spartan theme

Use Spartan's Angular schematic to generate the light and dark variables:

```bash
ng g @spartan-ng/cli:ui-theme
```

No Ngxdocs component files need to be regenerated after changing presets.

## Customize with CSS variables

Define the light values on `:root` and dark values on `.dark`. The most important tokens are:

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.52 0.2 18);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.96 0.02 18);
  --accent-foreground: oklch(0.35 0.14 18);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.52 0.2 18);
  --radius: 0.625rem;
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.72 0.16 18);
  --primary-foreground: oklch(0.145 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0.03 18);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.72 0.16 18);
}
```

The bridge also exposes the `--color-fd-*` Tailwind tokens used by Ngxdocs typography, keeping custom utilities and built-in components on the same palette.
