# Contributing Guide

Thank you for your interest in contributing to ngxdocs. This guide explains how
to propose changes and run the project locally.

## Guidelines

ngxdocs is an [Nx](https://nx.dev/) monorepo managed with
[pnpm](https://pnpm.io/) and released with
[Tegami](https://tegami.fuma-nama.dev/).

### Before submitting

- Search the existing issues and pull requests for related work.
- Keep each pull request focused and explain the reason for the change.
- Run `pnpm fmt` before committing.
- Add a changelog with `pnpm tegami` when changing a published package.
- Run `pnpm check` before opening a pull request.

### New features

Open a feature request before starting a significant feature. Describe the use
case, expected behavior, and any alternatives you considered. Once the proposal
has been discussed, submit a focused pull request.

### Bug fixes

Include clear reproduction steps and describe the expected and actual behavior.
Link the related issue when one exists, and add or update tests that demonstrate
the fix where practical.

### Documentation

Documentation contributions are welcome. Check technical accuracy, spelling,
links, and examples before submitting. The documentation source is located in
[`apps/docs/src/content`](./apps/docs/src/content).

## Local development

### Prerequisites

- [Node.js](https://nodejs.org/) 24 or newer
- [pnpm](https://pnpm.io/) 10.32.0
- [Git](https://git-scm.com/)

### Setup

Fork the repository, then clone your fork:

```bash
git clone https://github.com/<your-username>/ngxdocs.git
cd ngxdocs
corepack enable
pnpm install
```

Build the workspace packages before starting the documentation app:

```bash
pnpm build
pnpm dev
```

The development server does not require additional environment variables.

### Checks

Run the same validation used by CI:

```bash
pnpm check
```

Individual checks are also available while iterating:

```bash
pnpm fmt:check
pnpm lint
pnpm build
pnpm verify:urls
pnpm test
```

## Pull requests

- Target the `main` branch.
- Link related issues and summarize the user-visible behavior.
- Include screenshots or recordings for visual changes.
- Ensure all required checks pass.
- Do not edit package versions manually; Tegami manages releases.
