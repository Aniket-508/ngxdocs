# ngxdocs

An Angular and Analog documentation framework working toward evidence-backed parity with all 36 current Fumadocs package families.

The monorepo keeps Fumadocs-style package naming: unscoped Fumadocs packages map to names such as `ngxdocs-core`, `ngxdocs-ui`, and `ngxdocs-openapi`; scoped packages map to equivalents such as `@ngxdocs/api-docs` and `@ngxdocs/graphql`.

## Workspace

- `apps/docs` — the production Analog documentation application and live package showcase.
- `packages/*` — independently buildable and testable framework packages.
- `parity/fumadocs-packages.json` — the authoritative 36-package parity contract and current status.
- `parity/fumadocs-surface.json` — the pinned Fumadocs public-entrypoint inventory.
- `PARITY.md` — the human-readable package and capability matrix.

## Requirements

- Node.js `24` or newer
- pnpm `10.32.0`

## Development

```sh
pnpm install
pnpm dev
```

The docs app is served by Analog and uses the workspace packages directly.

## Quality gates

```sh
pnpm parity:status
pnpm verify:parity # strict; red until all packages are implemented
pnpm test
pnpm build
pnpm lint
pnpm fmt:check
```

The production build also prerenders the docs, creates the sitemap and LLM indexes, and rejects broken links.

## Versioning and publishing

The workspace uses [Tegami](https://tegami.fuma-nama.dev/) for changelogs,
package versioning, coordinated release groups, npm trusted publishing, GitHub
tags, and releases.

Create a changelog whenever a published package changes:

```sh
pnpm tegami
```

Commit the generated `.tegami/*.md` file. On `main`, the publish workflow runs
`pnpm tegami ci`: it opens or updates the **Version Packages** pull request when
changelogs are pending, then publishes the packages after that pull request is
merged. Tegami generates `.tegami/publish-lock.yaml` in the version pull
request; do not create or edit that lock manually.

Before the first release, configure npm trusted publishing for the packages:

```sh
pnpm release:pretrust:dry-run
pnpm release:pretrust
```
