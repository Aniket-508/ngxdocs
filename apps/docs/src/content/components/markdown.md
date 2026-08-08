---
title: Markdown components
description: Author callouts, tabs, code blocks, tables, and linked headings in Markdown.
section: Components
sectionOrder: 3
order: 2
---

Analog renders Markdown with Marked and highlights code with Shiki. ngxdocs supplies extensions and progressive behavior for documentation-specific patterns.

## Callouts

Use fenced directives for notes that need extra emphasis.

:::tip
Callouts accept normal **Markdown**, including links and inline `code`.
:::

:::warning
Use warnings sparingly. If every paragraph is emphasized, none of them are.
:::

## Tabs

Use the MDX-compatible tabs syntax when the same instruction has multiple variants.

<Tabs>
<TabItem label="pnpm">

```bash
pnpm add ngxdocs-core
```

</TabItem>
<TabItem label="npm">

```bash
npm install ngxdocs-core
```

</TabItem>
</Tabs>

## Code blocks

Code is syntax highlighted at build time. A copy button is added after hydration and remains keyboard accessible.

```ts
const docs = inject(DocsSource);
const page = docs.getPage("introduction");
```

## Tables and headings

Tables scroll on narrow screens. Level two through four headings receive stable anchors and appear in the table of contents.
