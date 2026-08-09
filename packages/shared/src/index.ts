import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, resolve, sep } from "node:path";

import { glob } from "tinyglobby";

export interface WalkFilesOptions {
  extensions?: readonly string[];
}

export interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  [key: string]: unknown;
}

export interface RegistryComponentFile {
  type: "layout" | "lib" | "components";
  path: string;
  target?: string;
}

export interface RegistryComponent {
  name: string;
  unlisted?: boolean;
  files: RegistryComponentFile[];
}

export async function findSlotComponents(
  dir: string
): Promise<RegistryComponent[]> {
  const slots: RegistryComponent[] = [];
  for (const file of await glob("layouts/**/slots/*", { cwd: dir })) {
    const relativePath = relative("layouts", file);
    const name = relativePath
      .split(sep)
      .filter((value) => value !== "slots")
      .join("/")
      .slice(0, -extname(relativePath).length);
    slots.push({
      files: [
        {
          path: normalizePath(file),
          target: normalizePath(join("<dir>", relativePath)),
          type: "layout",
        },
      ],
      name: `slots/${name}`,
      unlisted: true,
    });
  }
  return slots.sort((left, right) => left.name.localeCompare(right.name));
}

export const commonComponents: RegistryComponent[] = [
  {
    files: [{ path: "utils/urls.ts", type: "lib" }],
    name: "urls",
    unlisted: true,
  },
  {
    files: [{ path: "utils/classes.ts", type: "lib" }],
    name: "classes",
    unlisted: true,
  },
  {
    files: [
      {
        path: "components/toc/active-heading.ts",
        target: "<dir>/toc/active-heading.ts",
        type: "components",
      },
      {
        path: "components/toc/toc.ts",
        target: "<dir>/toc/toc.ts",
        type: "components",
      },
    ],
    name: "toc",
    unlisted: true,
  },
];

export interface CompilePackageTranslationsOptions {
  cwd?: string;
  input?: string[];
  typesOutput?: string;
  jsonOutput?: string;
  extraKeys?: string[];
}

export async function compilePackageTranslations(
  options: CompilePackageTranslationsOptions = {}
): Promise<string[]> {
  const cwd = options.cwd ?? process.cwd();
  const keys = new Set(options.extraKeys ?? []);
  const files = await glob(options.input ?? ["src/**/*.ts", "src/**/*.html"], {
    cwd,
  });
  for (const file of files) {
    const source = await readFile(resolve(cwd, file), "utf8");
    for (const match of source.matchAll(/\$localize`:[^`]*?@@([\w.-]+):/g)) {
      keys.add(match[1]);
    }
    for (const match of source.matchAll(
      /\b(?:t|translate)\(\s*["']([^"']+)["']/g
    )) {
      keys.add(match[1]);
    }
  }
  const output = [...keys].sort();
  const typesOutput = resolve(
    cwd,
    options.typesOutput ?? "src/.translations/index.ts"
  );
  const jsonOutput = resolve(
    cwd,
    options.jsonOutput ?? "src/.translations/keys.json"
  );
  await mkdir(dirname(typesOutput), { recursive: true });
  await writeFile(
    typesOutput,
    `export const translationKeys = ${JSON.stringify(output, null, 2)} as const;\nexport type TranslationKey = (typeof translationKeys)[number];\n`,
    "utf8"
  );
  await mkdir(dirname(jsonOutput), { recursive: true });
  await writeFile(jsonOutput, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  return output;
}

export function packageTranslationsPlugin(
  options: CompilePackageTranslationsOptions = {}
) {
  return {
    buildStart: () => compilePackageTranslations(options),
    name: "generate-translations",
  };
}

export function normalizePath(path: string): string {
  return path.replaceAll("\\", "/");
}

export async function walkFiles(
  root: string,
  options: WalkFilesOptions = {}
): Promise<string[]> {
  const extensions = options.extensions
    ? new Set(
        options.extensions.map((value) =>
          value.startsWith(".") ? value : `.${value}`
        )
      )
    : undefined;
  const files: string[] = [];

  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(path);
      } else if (
        entry.isFile() &&
        (!extensions || extensions.has(extname(entry.name)))
      ) {
        files.push(path);
      }
    }
  }

  await walk(resolve(root));
  return files;
}

export async function readJson<T = PackageJson>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

export async function findClosestPackageJson(
  start: string
): Promise<string | undefined> {
  let current = resolve(
    start.endsWith("package.json") ? dirname(start) : start
  );
  while (true) {
    const candidate = join(current, "package.json");
    try {
      if ((await stat(candidate)).isFile()) {
        return candidate;
      }
    } catch {
      // Continue at the parent directory.
    }
    const parent = dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

export function packageDependencyNames(pkg: PackageJson): Set<string> {
  return new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
