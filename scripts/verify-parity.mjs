#!/usr/bin/env node

import { readFile, readdir, stat } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifestPath = resolve(root, "parity/fumadocs-packages.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const surface = JSON.parse(await readFile(resolve(root, "parity/fumadocs-surface.json"), "utf8"));
const docsPackage = JSON.parse(await readFile(resolve(root, "apps/docs/package.json"), "utf8"));
const docsDependencies = { ...docsPackage.dependencies, ...docsPackage.devDependencies };
const strict = process.argv.includes("--strict");
const statuses = new Set(["implemented", "partial", "missing"]);
const failures = [];
const seenSourcePaths = new Set();
const seenSourcePackages = new Set();
const counts = { implemented: 0, partial: 0, missing: 0 };

async function fileExists(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function docsRouteExists(route) {
  if (!route?.startsWith("/docs/")) return false;
  const slug = route.slice("/docs/".length);
  return (
    (await fileExists(resolve(root, "apps/docs/src/content", `${slug}.md`))) ||
    (await fileExists(resolve(root, "apps/docs/src/content", slug, "index.md"))) ||
    (await fileExists(resolve(root, "apps/docs/src/app/pages/docs", `${slug}.page.ts`)))
  );
}

function packageExportKeys(packageJson) {
  if (typeof packageJson.exports === "string") return ["."];
  if (!packageJson.exports || typeof packageJson.exports !== "object") return [];
  return Object.keys(packageJson.exports).filter((key) => key.startsWith("."));
}

async function walkFiles(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) await walkFiles(path, out);
    else out.push(path);
  }
  return out;
}

async function targetEntrypoints(targetDir, packageJson) {
  const absolute = resolve(root, targetDir);
  const files = await walkFiles(absolute);
  const secondary = files
    .filter(
      (file) =>
        file.endsWith(`${sep}ng-package.json`) && file !== resolve(absolute, "ng-package.json"),
    )
    .map((file) => `./${relative(absolute, resolve(file, "..")).replaceAll(sep, "/")}`);
  return new Set([".", ...packageExportKeys(packageJson), ...secondary]);
}

if (manifest.reference.commit !== surface.reference.commit) {
  failures.push("parity manifest and public-surface snapshot reference different commits");
}

for (const entry of manifest.packages) {
  const label = `${entry.sourcePackage} → ${entry.targetPackage}`;
  if (!statuses.has(entry.status)) failures.push(`${label}: invalid status ${entry.status}`);
  else counts[entry.status] += 1;

  if (seenSourcePaths.has(entry.sourcePath)) failures.push(`${label}: duplicate sourcePath`);
  if (seenSourcePackages.has(entry.sourcePackage))
    failures.push(`${label}: duplicate sourcePackage`);
  seenSourcePaths.add(entry.sourcePath);
  seenSourcePackages.add(entry.sourcePackage);

  if (entry.status !== "implemented" && entry.gaps.length === 0) {
    failures.push(`${label}: ${entry.status} entries must name their gaps`);
  }
  if (entry.status === "implemented" && entry.gaps.length > 0) {
    failures.push(`${label}: implemented entries cannot retain gaps`);
  }
  if (entry.status === "implemented" && !entry.behaviorEvidence?.length) {
    failures.push(`${label}: implemented entries require behavioral evidence`);
  }
  if (entry.status === "implemented" && !entry.docsEvidence?.length) {
    failures.push(`${label}: implemented entries require docs-app evidence`);
  }
  for (const evidence of entry.behaviorEvidence ?? []) {
    if (!(await fileExists(resolve(root, evidence)))) {
      failures.push(`${label}: behavioral evidence does not exist: ${evidence}`);
    }
  }
  for (const evidence of entry.docsEvidence ?? []) {
    if (!(await fileExists(resolve(root, evidence)))) {
      failures.push(`${label}: docs-app evidence does not exist: ${evidence}`);
    }
  }

  const packageJsonPath = resolve(root, entry.targetDir, "package.json");
  if (entry.status === "missing") {
    if (await fileExists(packageJsonPath)) {
      failures.push(`${label}: package exists but manifest still says missing`);
    }
    continue;
  }

  if (!(await fileExists(packageJsonPath))) {
    failures.push(`${label}: missing ${entry.targetDir}/package.json`);
    continue;
  }
  const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8"));
  if (packageJson.name !== entry.targetPackage) {
    failures.push(`${label}: manifest name differs from package.json name ${packageJson.name}`);
  }
  if (!entry.docsRoute) failures.push(`${label}: partial/implemented package lacks docsRoute`);
  else if (!(await docsRouteExists(entry.docsRoute))) {
    failures.push(`${label}: docs route ${entry.docsRoute} has no content or Angular page`);
  }

  const projectJsonPath = resolve(root, entry.targetDir, "project.json");
  if (!(await fileExists(projectJsonPath))) {
    failures.push(`${label}: missing ${entry.targetDir}/project.json`);
  } else {
    const projectJson = JSON.parse(await readFile(projectJsonPath, "utf8"));
    if (!projectJson.targets?.build) failures.push(`${label}: package lacks a build target`);
    if (!projectJson.targets?.test) failures.push(`${label}: package lacks a test target`);
  }

  if (docsDependencies[entry.targetPackage] !== "workspace:*") {
    failures.push(`${label}: apps/docs must consume the package through workspace:*`);
  }

  const referenceSurface = surface.packages.find((item) => item.sourcePath === entry.sourcePath);
  if (!referenceSurface) {
    failures.push(`${label}: missing pinned public-surface inventory`);
    continue;
  }
  if (entry.surfaceAudit?.referenceEntrypoints !== referenceSurface.referenceExports.length) {
    failures.push(`${label}: stale reference entrypoint count in parity manifest`);
  }
  const publicEntrypoints = await targetEntrypoints(entry.targetDir, packageJson);
  const mappings = new Map(
    (entry.entrypointMappings ?? []).map((mapping) => [mapping.source, mapping]),
  );
  const uncovered = referenceSurface.referenceExports.filter(
    (source) => !publicEntrypoints.has(source) && !mappings.has(source),
  );
  for (const mapping of mappings.values()) {
    if (!referenceSurface.referenceExports.includes(mapping.source)) {
      failures.push(`${label}: mapping references unknown source entrypoint ${mapping.source}`);
    }
    if (!mapping.target || !mapping.evidence?.length) {
      failures.push(`${label}: mapping ${mapping.source} needs target and evidence`);
    }
    for (const evidence of mapping.evidence ?? []) {
      if (!(await fileExists(resolve(root, evidence)))) {
        failures.push(`${label}: mapping evidence does not exist: ${evidence}`);
      }
    }
  }
  if (entry.status === "implemented" && uncovered.length > 0) {
    failures.push(`${label}: ${uncovered.length} public entrypoints remain uncovered`);
  }
}

if (strict && counts.implemented !== manifest.packages.length) {
  failures.push(
    `strict parity requires every package implemented; ${counts.partial} partial and ${counts.missing} missing remain`,
  );
}

console.log(
  `Fumadocs package parity: ${counts.implemented} implemented, ${counts.partial} partial, ${counts.missing} missing (${manifest.packages.length} total)`,
);

if (failures.length > 0) {
  console.error(`\n${failures.length} parity invariant${failures.length === 1 ? "" : "s"} failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(strict ? "strict parity gate passed ✓" : "parity manifest invariants passed ✓");
