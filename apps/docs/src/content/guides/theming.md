---
title: Theming
description: Brand the default UI with semantic CSS tokens and a persistent color scheme.
section: Guides
sectionOrder: 4
order: 2
---

The default theme uses semantic CSS custom properties. Override tokens globally or inside a product shell without modifying component templates.

## Color tokens

```css
:root {
  --bg: #ffffff;
  --fg: #172033;
  --fg-muted: #667085;
  --border: #e6e8ec;
  --brand: #c30f2e;
  --brand-soft: #fff0f2;
}

.dark {
  --bg: #0a1429;
  --fg: #e5e7eb;
  --brand: #f0445f;
}
```

## Theme modes

The built-in theme service supports `light`, `dark`, and `system`. The selection persists in local storage, while a small inline script applies dark mode before Angular bootstraps to avoid a flash of the wrong theme.

## Motion preferences

Smooth scrolling and decorative transitions respect `prefers-reduced-motion`. Interactive controls retain visible focus states in every theme.
