#!/usr/bin/env node
/**
 * Enumerates every content URL and checks it against a running development,
 * preview, or production server so route changes cannot silently break inbound
 * links.
 *
 * Usage:
 *   node apps/docs/scripts/verify-url-contract.mjs http://localhost:4400
 *   node apps/docs/scripts/verify-url-contract.mjs --static
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
const { dirname } = import.meta;
const target = process.argv[2] ?? "http://localhost:4400";
const staticMode = target === "--static";
const baseUrl = staticMode ? undefined : target.replace(/\/$/, "");
const contentDir = resolve(dirname, "../src/content");
const staticDir = resolve(dirname, "../../../dist/apps/docs/analog/public");
const locales = new Set([]);
const expectedMarkers = new Map([
  ["/", "Documentation that feels"],
  ["/docs/api-reference", "ngxdocs-openapi-reference"],
  ["/docs/api-schema", "ngxdocs-json-schema"],
  ["/docs/asyncapi", "ngxdocs-asyncapi-reference"],
  ["/docs/build-tooling", "data-build-tooling"],
  ["/docs/graphql", "ngxdocs-graphql-reference"],
  ["/docs/components/showcase", "ngxdocs-callout"],
  ["/docs/content-adapters", "data-content-adapters"],
  ["/docs/content-sources", "data-content-sources"],
  ["/docs/language-packs", "data-language-packs"],
  ["/docs/project-tooling", "data-project-tooling"],
  ["/docs/guides/search", "data-search-providers"],
]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = resolve(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else if (name.endsWith(".md")) {
      out.push(full);
    }
  }
  return out;
}

const urls = new Set(["/"]);
for (const file of walk(contentDir)) {
  const rel = relative(contentDir, file).replace(/\.md$/, "");

  // The root metadata assigns Quick Start the empty docs slug, so its public
  // URL is /docs. Keep this in sync with the matching prerender transform in
  // Vite.config.ts, which skips the non-canonical /docs/quick-start route.
  if (rel === "quick-start") {
    urls.add("/docs");
    continue;
  }

  const parts = rel.split("/");
  const index = parts.at(-1) === "index";
  if (index) {
    parts.pop();
  }
  if (locales.has(parts[0])) {
    const locale = parts.shift();
    if (parts.length) {
      urls.add(`/${locale}/docs/${parts.join("/")}`);
    }
  } else if (parts.length) {
    urls.add(`/docs/${parts.join("/")}`);
  }
}
const sortedUrls = [...urls].sort();

const failures = [];
for (const url of sortedUrls) {
  if (staticMode) {
    const file = resolve(staticDir, url.replace(/^\/+/, ""), "index.html");
    try {
      const html = readFileSync(file, "utf8");
      const marker = expectedMarkers.get(url);
      if (marker && !html.includes(marker)) {
        failures.push(`BODY ${url} (missing ${JSON.stringify(marker)})`);
      }
    } catch (error) {
      failures.push(`FILE ${url} (${error.message})`);
    }
    continue;
  }
  try {
    const response = await fetch(`${baseUrl}${url}`, {
      method: "GET",
      // Static hosts commonly canonicalize directory routes with a trailing
      // Slash. Follow that redirect and validate the final response instead
      // Of treating an otherwise healthy prerender as broken.
      redirect: "follow",
    });
    if (response.status < 200 || response.status >= 300) {
      failures.push(`${response.status} ${url}`);
      continue;
    }
    const marker = expectedMarkers.get(url);
    if (marker && !(await response.text()).includes(marker)) {
      failures.push(`BODY ${url} (missing ${JSON.stringify(marker)})`);
    }
  } catch (error) {
    failures.push(`ERR  ${url} (${error.message})`);
  }
}

console.log(
  staticMode
    ? `checked ${sortedUrls.length} URLs in ${staticDir}`
    : `checked ${sortedUrls.length} URLs against ${baseUrl}`
);
if (failures.length > 0) {
  console.error(`\n${failures.length} failed:`);
  for (const failure of failures.slice(0, 50)) {
    console.error(`  ${failure}`);
  }
  process.exit(1);
}
console.log("all URLs OK ✓");
