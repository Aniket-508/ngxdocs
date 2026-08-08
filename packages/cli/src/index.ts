import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export type CliComponent =
  | "accordion"
  | "banner"
  | "callout"
  | "card"
  | "code-block"
  | "dynamic-code-block"
  | "files"
  | "github-info"
  | "heading"
  | "image-zoom"
  | "inline-toc"
  | "navigation-menu"
  | "page-actions"
  | "steps"
  | "tabs"
  | "toc"
  | "type-table";

export interface ScaffoldFile {
  path: string;
  content: string;
}

export interface InitOptions {
  appRoot?: string;
  contentDir?: string;
  brand?: string;
  localSearch?: boolean;
}

export interface ApplyScaffoldOptions {
  cwd?: string;
  overwrite?: boolean;
}

export interface ComponentRegistryEntry {
  readonly name: CliComponent;
  readonly description?: string;
  readonly files: readonly ScaffoldFile[];
  readonly dependencies?: readonly string[];
}

export interface ComponentRegistryDocument {
  readonly version: number;
  readonly components: readonly ComponentRegistryEntry[];
}

export interface ScaffoldDiff {
  readonly path: string;
  readonly status: "create" | "update" | "unchanged";
  readonly before?: string;
  readonly after: string;
  readonly patch: readonly string[];
}

export const componentRegistry: ReadonlyArray<CliComponent> = [
  "accordion",
  "banner",
  "callout",
  "card",
  "code-block",
  "dynamic-code-block",
  "files",
  "github-info",
  "heading",
  "image-zoom",
  "inline-toc",
  "navigation-menu",
  "page-actions",
  "steps",
  "tabs",
  "toc",
  "type-table",
];

export const builtInRegistry: ComponentRegistryDocument = {
  version: 1,
  components: componentRegistry.map((name) => ({
    name,
    description: `Angular wrapper for the ngxdocs ${name} primitive.`,
    files: createComponentPlan([name]),
    dependencies: ["ngxdocs-ui"],
  })),
};

export function createInitPlan(options: InitOptions = {}): ScaffoldFile[] {
  const appRoot = options.appRoot ?? "src/app";
  const contentDir = options.contentDir ?? "src/content";
  const brand = options.brand ?? "My Docs";
  return [
    {
      path: `${appRoot}/ngxdocs.config.ts`,
      content: `import { provideNgxDocs } from "ngxdocs-core";\nimport { provideAnalogDocs } from "@ngxdocs/content";\n\nexport const ngxdocsProviders = [\n  provideNgxDocs({\n    brand: { name: ${JSON.stringify(brand)}, logoSrc: "/logo.svg" },\n    search: { type: ${JSON.stringify(options.localSearch === false ? "algolia" : "local")} },\n  }),\n  provideAnalogDocs(),\n];\n`,
    },
    {
      path: `${contentDir}/introduction.md`,
      content: `---\ntitle: Introduction\ndescription: Welcome to ${brand}.\norder: 1\n---\n\n# ${brand}\n\nStart writing your documentation here.\n`,
    },
    {
      path: "ngxdocs.config.json",
      content: `${JSON.stringify({ appRoot, contentDir, ui: "ngxdocs-ui" }, null, 2)}\n`,
    },
  ];
}

export function createComponentPlan(
  components: readonly CliComponent[],
  targetDir = "src/app/components/docs",
): ScaffoldFile[] {
  return components.map((component) => {
    if (!componentRegistry.includes(component)) {
      throw new Error(`Unknown ngxdocs component: ${component}`);
    }
    const className = componentClassName(component);
    return {
      path: `${targetDir}/${component}.ts`,
      content: `import { Component } from "@angular/core";\nimport { ${className} } from "ngxdocs-ui";\n\n@Component({\n  selector: "app-docs-${component}",\n  imports: [${className}],\n  template: \`<ngxdocs-${component}><ng-content /></ngxdocs-${component}>\`,\n})\nexport class Docs${className} {}\n`,
    };
  });
}

export async function fetchComponentRegistry(
  url: string,
  options: { fetch?: typeof fetch; signal?: AbortSignal } = {},
): Promise<ComponentRegistryDocument> {
  const response = await (options.fetch ?? fetch)(url, { signal: options.signal });
  if (!response.ok) throw new Error(`Failed to fetch ngxdocs registry (${response.status})`);
  return validateRegistry(await response.json());
}

export function validateRegistry(value: unknown): ComponentRegistryDocument {
  if (!value || typeof value !== "object") throw new TypeError("Registry must be an object");
  const record = value as Record<string, unknown>;
  if (typeof record["version"] !== "number" || !Array.isArray(record["components"]))
    throw new TypeError("Registry must contain a numeric version and components array");
  const components = record["components"].map((item) => {
    if (!item || typeof item !== "object") throw new TypeError("Invalid registry component");
    const entry = item as Record<string, unknown>;
    if (
      !componentRegistry.includes(entry["name"] as CliComponent) ||
      !Array.isArray(entry["files"])
    )
      throw new TypeError(`Invalid registry component: ${String(entry["name"])}`);
    const files = entry["files"].map((file) => {
      if (!file || typeof file !== "object") throw new TypeError("Invalid registry file");
      const candidate = file as Record<string, unknown>;
      if (typeof candidate["path"] !== "string" || typeof candidate["content"] !== "string")
        throw new TypeError("Registry files require path and content strings");
      return { path: candidate["path"], content: candidate["content"] };
    });
    return {
      name: entry["name"] as CliComponent,
      description: typeof entry["description"] === "string" ? entry["description"] : undefined,
      dependencies: Array.isArray(entry["dependencies"])
        ? entry["dependencies"].filter(
            (dependency): dependency is string => typeof dependency === "string",
          )
        : undefined,
      files,
    };
  });
  return { version: record["version"], components };
}

export function createRegistryPlan(
  names: readonly CliComponent[],
  registry: ComponentRegistryDocument = builtInRegistry,
): ScaffoldFile[] {
  const entries = new Map(registry.components.map((entry) => [entry.name, entry]));
  return names.flatMap((name) => {
    const entry = entries.get(name);
    if (!entry)
      throw new Error(`Component ${name} is unavailable in registry v${registry.version}`);
    return entry.files.map((file) => ({ ...file }));
  });
}

export async function diffScaffold(
  files: readonly ScaffoldFile[],
  options: { cwd?: string } = {},
): Promise<ScaffoldDiff[]> {
  const cwd = options.cwd ?? process.cwd();
  return Promise.all(
    files.map(async (file) => {
      let before: string | undefined;
      try {
        before = await readFile(resolve(cwd, file.path), "utf8");
      } catch {
        // Missing files are reported as creates.
      }
      const status =
        before === undefined ? "create" : before === file.content ? "unchanged" : "update";
      return {
        path: file.path,
        status,
        before,
        after: file.content,
        patch: createLineDiff(before ?? "", file.content),
      };
    }),
  );
}

export async function updateComponents(
  names: readonly CliComponent[],
  registry: ComponentRegistryDocument = builtInRegistry,
  options: ApplyScaffoldOptions = {},
): Promise<{ written: string[]; diff: ScaffoldDiff[] }> {
  const files = createRegistryPlan(names, registry);
  const diff = await diffScaffold(files, options);
  const written = await applyScaffold(
    files.filter((_, index) => diff[index].status !== "unchanged"),
    { ...options, overwrite: true },
  );
  return { written, diff };
}

export async function applyScaffold(
  files: readonly ScaffoldFile[],
  options: ApplyScaffoldOptions = {},
): Promise<string[]> {
  const cwd = options.cwd ?? process.cwd();
  const written: string[] = [];
  for (const file of files) {
    const destination = resolve(cwd, file.path);
    if (!options.overwrite) {
      try {
        await readFile(destination, "utf8");
        throw new Error(`Refusing to overwrite ${file.path}; pass --overwrite to replace it.`);
      } catch (error) {
        if (error instanceof Error && error.message.startsWith("Refusing")) throw error;
      }
    }
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, file.content, "utf8");
    written.push(destination);
  }
  return written;
}

export interface DoctorResult {
  ok: boolean;
  checks: Array<{ name: string; ok: boolean; message: string }>;
}

export async function doctor(cwd = process.cwd()): Promise<DoctorResult> {
  const checks: DoctorResult["checks"] = [];
  for (const path of ["package.json", "ngxdocs.config.json"]) {
    try {
      await readFile(resolve(cwd, path), "utf8");
      checks.push({ name: path, ok: true, message: "found" });
    } catch {
      checks.push({ name: path, ok: false, message: "missing" });
    }
  }
  return { ok: checks.every((check) => check.ok), checks };
}

function componentClassName(component: CliComponent): string {
  const aliases: Partial<Record<CliComponent, string>> = {
    "dynamic-code-block": "DynamicCodeBlock",
    "github-info": "GitHubInfo",
    "image-zoom": "ImageZoom",
    "inline-toc": "InlineToc",
    "page-actions": "PageActions",
    toc: "Toc",
  };
  return (
    aliases[component] ??
    component
      .split("-")
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join("")
  );
}

function createLineDiff(before: string, after: string): string[] {
  if (before === after) return [];
  const left = before.split("\n");
  const right = after.split("\n");
  const patch: string[] = [];
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index++) {
    if (left[index] === right[index]) continue;
    if (left[index] !== undefined) patch.push(`-${left[index]}`);
    if (right[index] !== undefined) patch.push(`+${right[index]}`);
  }
  return patch;
}
