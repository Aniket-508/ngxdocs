import { spawn } from "node:child_process";
import { access, mkdir, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

import { versionCatalog } from "create-ngxdocs-versions";

export type NgxdocsPackageManager = "pnpm" | "npm" | "yarn" | "bun";
export type NgxdocsTemplate = "docs" | "blog" | "api";

export interface CreateNgxdocsOptions {
  name: string;
  cwd?: string;
  packageManager?: NgxdocsPackageManager;
  template?: NgxdocsTemplate;
  tailwind?: boolean;
  install?: boolean;
  git?: boolean;
  force?: boolean;
  log?: (message: string) => void;
  plugins?: TemplatePlugin[];
}

export type Template = NgxdocsTemplate;
export type PackageManager = NgxdocsPackageManager;

export interface Options {
  outputDir: string;
  template: Template;
  packageManager?: PackageManager;
  installDeps?: boolean;
  initializeGit?: boolean;
  log?: (message: string) => void;
  plugins?: TemplatePlugin[];
}

export interface TemplateInfo {
  value: Template;
  appDir: string;
  rename?: (file: string) => string;
}

export interface TemplatePluginContext {
  template: TemplateInfo;
  log: (message: string) => void;
  dest: string;
  appDir: string;
}

export type PackageJsonType = {
  name?: string;
  version?: string;
  private?: boolean;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
} & Record<string, unknown>;

type Awaitable<T> = T | Promise<T>;

export interface TemplatePlugin {
  /** Optional Angular-facing identifier retained in previews and diagnostics. */
  name?: string;
  template?: (
    this: Pick<TemplatePluginContext, "dest">,
    info: TemplateInfo
  ) => Awaitable<void | TemplateInfo>;
  packageJson?: (
    this: TemplatePluginContext,
    packageJson: PackageJsonType
  ) => Awaitable<void | PackageJsonType>;
  afterWrite?: (this: TemplatePluginContext) => Awaitable<void>;
  readme?: (
    this: TemplatePluginContext,
    content: string
  ) => Awaitable<void | string>;
}

export interface PlannedFile {
  path: string;
  content: string;
}

export interface CreateProjectPlan {
  directory: string;
  packageManager: NgxdocsPackageManager;
  template: NgxdocsTemplate;
  files: readonly PlannedFile[];
  installCommand: readonly string[];
  devCommand: string;
}

export function validateProjectName(value: string): string {
  const name = value.trim();
  if (!/^[a-z][a-z0-9-]*$/.test(name)) {
    throw new Error(
      "Project name must start with a lowercase letter and contain only lowercase letters, digits, or hyphens"
    );
  }
  return name;
}

export function createProjectPlan(
  options: CreateNgxdocsOptions
): CreateProjectPlan {
  const name = validateProjectName(options.name);
  const packageManager = options.packageManager ?? "pnpm";
  const template = options.template ?? "docs";
  const tailwind = options.tailwind ?? true;
  const directory = resolve(options.cwd ?? process.cwd(), name);
  const dependencies: Record<string, string> = {
    "@analogjs/content": versionCatalog["@analogjs/content"],
    "@analogjs/platform": versionCatalog["@analogjs/platform"],
    "@angular/common": versionCatalog["@angular/common"],
    "@angular/core": versionCatalog["@angular/core"],
    "@angular/platform-browser": versionCatalog["@angular/platform-browser"],
    "@angular/router": versionCatalog["@angular/router"],
    "@ngxdocs/vite": versionCatalog["@ngxdocs/vite"],
    "ngxdocs-core": versionCatalog["ngxdocs-core"],
    "ngxdocs-ui": versionCatalog["ngxdocs-ui"],
    rxjs: versionCatalog.rxjs,
    tslib: versionCatalog.tslib,
    "zone.js": versionCatalog["zone.js"],
  };
  const devDependencies: Record<string, string> = {
    "@analogjs/vite-plugin-angular":
      versionCatalog["@analogjs/vite-plugin-angular"],
    "@angular/compiler-cli": versionCatalog["@angular/compiler-cli"],
    typescript: versionCatalog.typescript,
    vite: versionCatalog.vite,
  };
  if (tailwind) {
    devDependencies["@tailwindcss/vite"] = versionCatalog["@tailwindcss/vite"];
    devDependencies["tailwindcss"] = versionCatalog.tailwindcss;
  }
  const files: PlannedFile[] = [
    {
      content: `${JSON.stringify({ dependencies, devDependencies, name, private: true, scripts: { build: "vite build", dev: "vite", preview: "vite preview" }, type: "module" }, null, 2)}\n`,
      path: "package.json",
    },
    { content: viteConfig(tailwind), path: "vite.config.ts" },
    {
      content: `${JSON.stringify({ compilerOptions: { experimentalDecorators: true, module: "ESNext", moduleResolution: "Bundler", skipLibCheck: true, strict: true, target: "ES2022", useDefineForClassFields: false }, include: ["src/**/*.ts"] }, null, 2)}\n`,
      path: "tsconfig.json",
    },
    {
      content:
        '<!doctype html>\n<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ngxdocs</title></head><body><app-root></app-root><script type="module" src="/src/main.ts"></script></body></html>\n',
      path: "index.html",
    },
    {
      content:
        'import "zone.js";\nimport { bootstrapApplication } from "@angular/platform-browser";\nimport App from "./app/app";\nbootstrapApplication(App);\n',
      path: "src/main.ts",
    },
    { content: appComponent(name, template), path: "src/app/app.ts" },
    { content: templateContent(template), path: "src/content/index.md" },
    {
      content: tailwind
        ? '@import "tailwindcss";\n@import "ngxdocs-ui/styles.css";\n'
        : ":root { font-family: system-ui, sans-serif; }\n",
      path: "src/styles.css",
    },
    { content: "node_modules\ndist\n.analog\n.env\n", path: ".gitignore" },
    {
      content: `# ${name}\n\nGenerated with create-ngxdocs-app.\n\n\`${getInstallCommand(packageManager).join(" ")}\`\n`,
      path: "README.md",
    },
  ];
  return {
    devCommand: `${packageManager} dev`,
    directory,
    files,
    installCommand: getInstallCommand(packageManager),
    packageManager,
    template,
  };
}

export async function createNgxdocsApp(
  options: CreateNgxdocsOptions
): Promise<CreateProjectPlan> {
  const plugins = options.plugins ?? [];
  let template: TemplateInfo = {
    appDir: "src",
    value: options.template ?? "docs",
  };
  const initialDirectory = resolve(
    options.cwd ?? process.cwd(),
    validateProjectName(options.name)
  );
  for (const plugin of plugins) {
    template =
      (await plugin.template?.call({ dest: initialDirectory }, template)) ??
      template;
  }

  const basePlan = createProjectPlan({ ...options, template: template.value });
  const context: TemplatePluginContext = {
    appDir: join(basePlan.directory, template.appDir),
    dest: basePlan.directory,
    log: options.log ?? console.log,
    template,
  };
  const files = [...basePlan.files];
  const packageIndex = files.findIndex((file) => file.path === "package.json");
  if (packageIndex !== -1) {
    let packageJson = JSON.parse(
      files[packageIndex].content
    ) as PackageJsonType;
    for (const plugin of plugins) {
      packageJson =
        (await plugin.packageJson?.call(context, packageJson)) ?? packageJson;
    }
    files[packageIndex] = {
      content: `${JSON.stringify(packageJson, null, 2)}\n`,
      path: "package.json",
    };
  }
  const readmeIndex = files.findIndex((file) => file.path === "README.md");
  if (readmeIndex !== -1) {
    let { content } = files[readmeIndex];
    for (const plugin of plugins) {
      content = (await plugin.readme?.call(context, content)) ?? content;
    }
    files[readmeIndex] = { content, path: "README.md" };
  }
  const plan: CreateProjectPlan = { ...basePlan, files };
  await assertWritableTarget(plan.directory, options.force ?? false);
  await mkdir(plan.directory, { recursive: true });
  for (const file of plan.files) {
    const destination = join(plan.directory, file.path);
    await mkdir(resolve(destination, ".."), { recursive: true });
    await writeFile(destination, file.content);
  }
  for (const plugin of plugins) {
    await plugin.afterWrite?.call(context);
  }
  if (options.install) {
    await run(
      plan.installCommand[0],
      plan.installCommand.slice(1),
      plan.directory
    );
  }
  if (options.git) {
    await run("git", ["init"], plan.directory);
    await run("git", ["add", "."], plan.directory);
  }
  return plan;
}

/** Reference-compatible creator entry point. */
export async function create(options: Options): Promise<void> {
  await createNgxdocsApp({
    cwd: dirname(options.outputDir),
    git: options.initializeGit,
    install: options.installDeps,
    log: options.log,
    name: basename(options.outputDir),
    packageManager: options.packageManager,
    plugins: options.plugins,
    template: options.template,
  });
}

export function getInstallCommand(
  packageManager: NgxdocsPackageManager
): readonly string[] {
  return packageManager === "yarn" ? ["yarn"] : [packageManager, "install"];
}

async function assertWritableTarget(
  directory: string,
  force: boolean
): Promise<void> {
  try {
    await access(directory);
  } catch {
    return;
  }
  if (!force && (await readdir(directory)).length > 0) {
    throw new Error(`Target directory is not empty: ${directory}`);
  }
}

function run(
  command: string,
  args: readonly string[],
  cwd: string
): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { cwd, stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolvePromise()
        : reject(new Error(`${command} exited with code ${code}`))
    );
  });
}

function viteConfig(tailwind: boolean): string {
  return `import analog from "@analogjs/platform";\n${tailwind ? 'import tailwindcss from "@tailwindcss/vite";\n' : ""}import { ngxdocs } from "@ngxdocs/vite";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({\n  plugins: [analog({ static: true }), ngxdocs({ siteName: "Ngxdocs" })${tailwind ? ", tailwindcss()" : ""}],\n});\n`;
}

function appComponent(name: string, template: NgxdocsTemplate): string {
  return `import { Component } from "@angular/core";\n\n@Component({\n  selector: "app-root",\n  standalone: true,\n  template: \`<main><h1>${name}</h1><p>${template === "api" ? "API reference" : (template === "blog" ? "Writing and notes" : "Angular documentation")}</p></main>\`,\n})\nexport default class App {}\n`;
}

function templateContent(template: NgxdocsTemplate): string {
  const title =
    template === "api"
      ? "API reference"
      : (template === "blog"
        ? "Welcome to the blog"
        : "Introduction");
  return `---\ntitle: ${title}\ndescription: Generated by create-ngxdocs-app.\n---\n\n# ${title}\n\nYour Analog-powered Ngxdocs project is ready.\n`;
}
