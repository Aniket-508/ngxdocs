import { readFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";

import {
  formatAddCommand,
  formatInstallCommand,
  isLocalRegistryDependency,
} from "./commands";
import type { PackageManager } from "./commands";
import type { AngularRegistryFile, AngularRegistryItem } from "./types";

export type ManualInstallationSnippet =
  | { kind: "file"; lang: string; code: string; path: string; title: string }
  | { kind: "docs"; content: string }
  | {
      kind: "cssVars" | "css" | "tailwind" | "envVars";
      lang: string;
      code: string;
    }
  | {
      kind: "dependencies" | "devDependencies" | "registryDependencies";
      lang: "bash";
      codeTabs: Record<PackageManager, string>;
      dependencies: string[];
    };

export interface GetManualInstallationOptions {
  name: string;
  /** Inline local registry dependencies recursively. @defaultValue `true` */
  includeRegistryDependencies?: boolean;
}

export interface RegistryContext {
  registryPath: string;
  directory: string;
}

export async function getManualInstallation(
  this: RegistryContext,
  options: GetManualInstallationOptions
): Promise<ManualInstallationSnippet[]> {
  const includeRegistryDependencies =
    options.includeRegistryDependencies ?? true;
  const items = await collectItems(
    this.directory,
    options.name,
    includeRegistryDependencies
  );
  return createManualInstallation(items, { includeRegistryDependencies });
}

/** Pure formatter used by browsers, docs previews, and the filesystem-backed registry API. */
export function createManualInstallation(
  items: readonly AngularRegistryItem[],
  options: { includeRegistryDependencies?: boolean } = {}
): ManualInstallationSnippet[] {
  const includeRegistryDependencies =
    options.includeRegistryDependencies ?? true;
  const dependencies = new Set<string>();
  const devDependencies = new Set<string>();
  const registryDependencies = new Set<string>();
  const snippets: ManualInstallationSnippet[] = [];

  for (const item of items) {
    for (const dependency of item.dependencies ?? []) {
      dependencies.add(dependency);
    }
    for (const dependency of item.devDependencies ?? []) {
      devDependencies.add(dependency);
    }
    if (!includeRegistryDependencies) {
      for (const dependency of item.registryDependencies ?? []) {
        registryDependencies.add(dependency);
      }
    }
    if (item.docs) {
      snippets.push({ content: item.docs, kind: "docs" });
    }
    if (item.envVars && Object.keys(item.envVars).length > 0) {
      snippets.push({
        code: formatEnvVars(item.envVars),
        kind: "envVars",
        lang: "dotenv",
      });
    }
    if (item.cssVars && hasCssVars(item.cssVars)) {
      snippets.push({
        code: formatCssVars(item.cssVars),
        kind: "cssVars",
        lang: "css",
      });
    }
    if (item.css && Object.keys(item.css).length > 0) {
      snippets.push({
        code: formatCssRules(item.css),
        kind: "css",
        lang: "css",
      });
    }
    if (item.tailwind?.config && Object.keys(item.tailwind.config).length > 0) {
      snippets.push({
        code: `export default ${JSON.stringify(item.tailwind.config, null, 2)}`,
        kind: "tailwind",
        lang: "ts",
      });
    }
    for (const file of item.files ?? []) {
      if (!file.content) {
        continue;
      }
      snippets.push({
        code: file.content,
        kind: "file",
        lang: languageFor(file.path),
        path: displayPath(file),
        title: basename(file.path),
      });
    }
  }

  const installs: ManualInstallationSnippet[] = [];
  if (dependencies.size > 0) {
    const values = [...dependencies];
    installs.push({
      codeTabs: formatInstallCommand(values),
      dependencies: values,
      kind: "dependencies",
      lang: "bash",
    });
  }
  if (devDependencies.size > 0) {
    const values = [...devDependencies];
    installs.push({
      codeTabs: formatInstallCommand(values, true),
      dependencies: values,
      kind: "devDependencies",
      lang: "bash",
    });
  }
  if (registryDependencies.size > 0) {
    const values = [...registryDependencies];
    installs.push({
      codeTabs: formatAddCommand(values),
      dependencies: values,
      kind: "registryDependencies",
      lang: "bash",
    });
  }
  return [...installs, ...snippets];
}

async function collectItems(
  directory: string,
  name: string,
  includeDependencies: boolean
): Promise<AngularRegistryItem[]> {
  const items = new Map<string, AngularRegistryItem | null>();
  const queue = [join(directory, `${name}.json`)];
  for (let index = 0; index < queue.length; index += 1) {
    const path = queue[index];
    if (items.has(path)) {
      continue;
    }
    const content = await readFile(path, "utf8").catch(() => null);
    if (!content) {
      items.set(path, null);
      continue;
    }
    const item = JSON.parse(content) as AngularRegistryItem;
    items.set(path, item);
    if (!includeDependencies) {
      continue;
    }
    for (const dependency of item.registryDependencies ?? []) {
      if (isLocalRegistryDependency(dependency)) {
        queue.push(join(directory, `${dependency}.json`));
      }
    }
  }
  return [...items.values()].filter(
    (item): item is AngularRegistryItem => item !== null
  );
}

function displayPath(file: AngularRegistryFile): string {
  if (file.target) {
    return file.target.startsWith("~/") ? file.target.slice(2) : file.target;
  }
  const fileName = basename(file.path);
  switch (file.type) {
    case "registry:ui": {
      return `src/app/components/ui/${fileName}`;
    }
    case "registry:component":
    case "registry:block": {
      return `src/app/components/${fileName}`;
    }
    case "registry:directive": {
      return `src/app/directives/${fileName}`;
    }
    case "registry:service": {
      return `src/app/services/${fileName}`;
    }
    case "registry:pipe": {
      return `src/app/pipes/${fileName}`;
    }
    case "registry:guard": {
      return `src/app/guards/${fileName}`;
    }
    case "registry:lib": {
      return `src/app/lib/${fileName}`;
    }
    default: {
      return file.path;
    }
  }
}

function languageFor(path: string): string {
  if (basename(path).startsWith(".env")) {
    return "dotenv";
  }
  const extension = extname(path);
  if ([".mts", ".cts"].includes(extension)) {
    return "ts";
  }
  if ([".mjs", ".cjs"].includes(extension)) {
    return "js";
  }
  return extension.slice(1);
}

function hasCssVars(
  value: NonNullable<AngularRegistryItem["cssVars"]>
): boolean {
  return [value.theme, value.light, value.dark].some(
    (record) => record && Object.keys(record).length > 0
  );
}

function formatCssVars(
  value: NonNullable<AngularRegistryItem["cssVars"]>
): string {
  const lines = ["@layer base {"];
  appendCssVariableBlock(lines, ":root", { ...value.theme, ...value.light });
  appendCssVariableBlock(lines, ".dark", value.dark ?? {});
  lines.push("}");
  return lines.join("\n");
}

function appendCssVariableBlock(
  lines: string[],
  selector: string,
  values: Record<string, string>
): void {
  if (Object.keys(values).length === 0) {
    return;
  }
  lines.push(`  ${selector} {`);
  for (const [name, value] of Object.entries(values)) {
    lines.push(`    --${name}: ${value};`);
  }
  lines.push("  }");
}

function formatCssRules(
  value: Record<string, unknown>,
  indentation = 0
): string {
  const pad = "  ".repeat(indentation);
  const lines: string[] = [];
  for (const [property, nested] of Object.entries(value)) {
    if (typeof nested === "string" || typeof nested === "number") {
      lines.push(`${pad}${property}: ${nested};`);
    } else if (Array.isArray(nested)) {
      lines.push(`${pad}${property}: ${nested.join(" ")};`);
    } else if (nested && typeof nested === "object") {
      lines.push(
        `${pad}${property} {`,
        formatCssRules(nested as Record<string, unknown>, indentation + 1)
      );
      lines.push(`${pad}}`);
    }
  }
  return lines.join("\n");
}

function formatEnvVars(value: Record<string, string>): string {
  return Object.entries(value)
    .map(([name, content]) => `${name}=${JSON.stringify(content)}`)
    .join("\n");
}
