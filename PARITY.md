# Fumadocs parity matrix

Reference: [`fuma-nama/fumadocs`](https://github.com/fuma-nama/fumadocs), commit `2b0f3f7d772ad73af1baba97c0a9140735b9da37`, audited 2026-08-08.

ngxdocs has all 36 Fumadocs package-family names laid out, but package presence is not parity. Current certified and partial counts are produced by `pnpm parity:status` while public entrypoints and behavior are matched through Angular standalone components, signals, providers, and Analog integrations.

The machine-readable source of truth is [`parity/fumadocs-packages.json`](parity/fumadocs-packages.json), backed by the pinned public-surface snapshot in [`parity/fumadocs-surface.json`](parity/fumadocs-surface.json). `pnpm parity:status` checks the manifest invariants; `pnpm verify:parity` intentionally fails until every package has full entrypoint coverage and behavioral evidence.

| Fumadocs reference              | ngxdocs package                | Exercised in `apps/docs`         |
| ------------------------------- | ------------------------------ | -------------------------------- |
| `@fumadocs/api-docs`            | `@ngxdocs/api-docs`            | `/docs/api-schema`               |
| `@fumadocs/asyncapi`            | `@ngxdocs/asyncapi`            | `/docs/asyncapi`                 |
| `@fumadocs/base-ui`             | `@ngxdocs/base-ui`             | `/docs/project-tooling`          |
| `@fumadocs/basehub`             | `@ngxdocs/basehub`             | `/docs/content-adapters`         |
| `@fumadocs/cli`                 | `@ngxdocs/cli`                 | `/docs/packages`                 |
| `@fumadocs/content`             | `@ngxdocs/content`             | `/docs/core-concepts/source-api` |
| `@fumadocs/content-collections` | `@ngxdocs/content-collections` | `/docs/content-sources`          |
| `fumadocs-core`                 | `ngxdocs-core`                 | `/docs/core-concepts/source-api` |
| `create-fumadocs-app`           | `create-ngxdocs-app`           | `/docs/project-tooling`          |
| `create-fumadocs-versions`      | `create-ngxdocs-versions`      | `/docs/framework-toolkit`        |
| `fumadocs-docgen`               | `ngxdocs-docgen`               | `/docs/content-sources`          |
| `fumadocs-epub`                 | `ngxdocs-epub`                 | `/docs/authoring-toolkit`        |
| `@fumadocs/graphql`             | `@ngxdocs/graphql`             | `/docs/graphql`                  |
| `@fumadocs/language`            | `@ngxdocs/language`            | `/docs/language-packs`           |
| `@fumadocs/local-content`       | `@ngxdocs/local-content`       | `/docs/content-sources`          |
| `@fumadocs/local-md`            | `@ngxdocs/local-md`            | `/docs/content-sources`          |
| `fumadocs-mdx`                  | `ngxdocs-mdx`                  | `/docs/components/markdown`      |
| `@fumadocs/mdx-remote`          | `@ngxdocs/mdx-remote`          | `/docs/content-sources`          |
| `@fumadocs/notion`              | `@ngxdocs/notion`              | `/docs/content-adapters`         |
| `fumadocs-obsidian`             | `ngxdocs-obsidian`             | `/docs/content-adapters`         |
| `fumadocs-openapi`              | `ngxdocs-openapi`              | `/docs/api-reference`            |
| `fumadocs-preview`              | `ngxdocs-preview`              | `/docs/project-tooling`          |
| `fumadocs-python`               | `ngxdocs-python`               | `/docs/project-tooling`          |
| `fumadocs-ui`                   | `ngxdocs-ui`                   | `/docs/components/showcase`      |
| `@fumadocs/sanity`              | `@ngxdocs/sanity`              | `/docs/content-adapters`         |
| `@fumadocs/satteri`             | `@ngxdocs/satteri`             | `/docs/authoring-toolkit`        |
| `@fumadocs/shadcn`              | `@ngxdocs/shadcn`              | `/docs/framework-toolkit`        |
| `shared`                        | `@ngxdocs/shared`              | `/docs/build-tooling`            |
| `@fumari/stf`                   | `@ngxdocs/schema-form`         | `/docs/framework-toolkit`        |
| `@fumadocs/story`               | `@ngxdocs/story`               | `/docs/authoring-toolkit`        |
| `@fumadocs/tailwind`            | `@ngxdocs/tailwind`            | `/docs/framework-toolkit`        |
| `tsconfig`                      | `@ngxdocs/tsconfig`            | `/docs/build-tooling`            |
| `fumadocs-twoslash`             | `ngxdocs-twoslash`             | `/docs/authoring-toolkit`        |
| `fumadocs-typescript`           | `ngxdocs-typescript`           | `/docs/content-sources`          |
| `@fumadocs/vite`                | `@ngxdocs/vite`                | `/docs/build-tooling`            |
| `vite-data`                     | `@ngxdocs/vite-data`           | `/docs/build-tooling`            |

## Implemented capability evidence

- Implemented rows in `parity/fumadocs-packages.json` carry both behavioral-test evidence and a concrete `apps/docs` integration file; `pnpm parity:status` rejects an implemented row if either is missing.
- Partial package families can contain useful implementations and docs showcases, but remain partial until their pinned public and behavioral surfaces are exhausted.

## Verification

```sh
pnpm parity:status
pnpm verify:parity # remains red while any package is partial
pnpm test
pnpm build
pnpm lint
pnpm fmt:check
```
