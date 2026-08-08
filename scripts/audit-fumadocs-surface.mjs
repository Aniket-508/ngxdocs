#!/usr/bin/env node

import { readFile, readdir, stat } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const referenceRoot = resolve(
  process.argv[2] ?? process.env.FUMADOCS_REFERENCE ?? "/private/tmp/ngxdocs-fumadocs-reference",
);
const manifest = JSON.parse(await readFile(resolve(root, "parity/fumadocs-packages.json"), "utf8"));

function packageExportKeys(packageJson) {
  if (typeof packageJson.exports === "string") return ["."];
  if (!packageJson.exports || typeof packageJson.exports !== "object") {
    return packageJson.main || packageJson.module || packageJson.types ? ["."] : [];
  }
  const keys = Object.keys(packageJson.exports).filter((key) => key.startsWith("."));
  return keys.length === 0 ? ["."] : keys;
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
  return [...new Set([".", ...packageExportKeys(packageJson), ...secondary])].sort();
}

const packages = [];
for (const entry of manifest.packages) {
  const referenceDir = resolve(referenceRoot, "packages", entry.sourcePath);
  const targetDir = resolve(root, entry.targetDir);
  const referencePackage = JSON.parse(
    await readFile(resolve(referenceDir, "package.json"), "utf8"),
  );
  const targetPackage = JSON.parse(await readFile(resolve(targetDir, "package.json"), "utf8"));
  const referenceFiles = await walkFiles(resolve(referenceDir, "src")).catch(() => []);
  const targetFiles = await walkFiles(resolve(targetDir, "src")).catch(() => []);
  const referenceExports = packageExportKeys(referencePackage).sort();
  const targetPublicEntrypoints = await targetEntrypoints(entry.targetDir, targetPackage);

  packages.push({
    sourcePath: entry.sourcePath,
    sourcePackage: entry.sourcePackage,
    targetPackage: entry.targetPackage,
    referenceExports,
    targetPublicEntrypoints,
    exactEntrypointMatches: referenceExports.filter((key) => targetPublicEntrypoints.includes(key)),
    unmatchedReferenceEntrypoints: referenceExports.filter(
      (key) => !targetPublicEntrypoints.includes(key),
    ),
    metrics: {
      referenceSourceFiles: referenceFiles.filter((file) => /\.(?:[cm]?[jt]sx?|css)$/.test(file))
        .length,
      referenceTestFiles: referenceFiles.filter((file) =>
        /\.(?:spec|test)\.[cm]?[jt]sx?$/.test(file),
      ).length,
      targetSourceFiles: targetFiles.filter((file) => /\.(?:[cm]?[jt]sx?|css)$/.test(file)).length,
      targetTestFiles: targetFiles.filter((file) => /\.(?:spec|test)\.[cm]?[jt]sx?$/.test(file))
        .length,
    },
  });
}

const head = (await readFile(resolve(referenceRoot, ".git/HEAD"), "utf8")).trim();
const commit = head.startsWith("ref: ")
  ? (await readFile(resolve(referenceRoot, ".git", head.slice(5)), "utf8")).trim()
  : head;

const report = {
  reference: {
    repository: "fuma-nama/fumadocs",
    commit,
  },
  generatedAt: new Date().toISOString(),
  totals: {
    packages: packages.length,
    referenceEntrypoints: packages.reduce((sum, item) => sum + item.referenceExports.length, 0),
    targetEntrypoints: packages.reduce((sum, item) => sum + item.targetPublicEntrypoints.length, 0),
    exactEntrypointMatches: packages.reduce(
      (sum, item) => sum + item.exactEntrypointMatches.length,
      0,
    ),
    unmatchedReferenceEntrypoints: packages.reduce(
      (sum, item) => sum + item.unmatchedReferenceEntrypoints.length,
      0,
    ),
  },
  packages,
};

console.log(JSON.stringify(report, null, 2));
