import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { applyScaffold, builtInRegistry } from "@ngxdocs/cli";
import type {
  ComponentRegistryDocument,
  ComponentRegistryEntry,
  ScaffoldFile,
} from "@ngxdocs/cli";
import type { LoadedConfig } from "@ngxdocs/cli/config";

export interface RegistryConnector {
  getComponent?: (
    name: string,
    subRegistry?: string
  ) => ComponentRegistryEntry | Promise<ComponentRegistryEntry>;
  get?: (
    name: string,
    subRegistry?: string
  ) => ComponentRegistryEntry | Promise<ComponentRegistryEntry>;
  registry?: ComponentRegistryDocument;
}

export interface InstallerDependencies {
  readonly dependencies: readonly string[];
  readonly devDependencies: readonly string[];
  hasRequired(): boolean;
  writeRequired(): Promise<void>;
  installRequired(packageManager?: string): Promise<void>;
}

export interface InstallResult {
  readonly written: readonly string[];
  readonly component: ComponentRegistryEntry;
  deps(): InstallerDependencies;
}

class DependencyPlan implements InstallerDependencies {
  readonly dependencies: readonly string[];
  readonly devDependencies: readonly string[];

  constructor(
    dependencies: readonly string[],
    devDependencies: readonly string[],
    private readonly cwd: string
  ) {
    this.dependencies = dependencies;
    this.devDependencies = devDependencies;
  }

  hasRequired(): boolean {
    return this.dependencies.length > 0 || this.devDependencies.length > 0;
  }

  async writeRequired(): Promise<void> {
    if (!this.hasRequired()) {
      return;
    }
    const packagePath = resolve(this.cwd, "package.json");
    const packageJson = JSON.parse(await readFile(packagePath, "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    packageJson.dependencies ??= {};
    packageJson.devDependencies ??= {};
    for (const dependency of this.dependencies) {
      packageJson.dependencies[dependency] ??= "latest";
    }
    for (const dependency of this.devDependencies) {
      packageJson.devDependencies[dependency] ??= "latest";
    }
    await writeFile(
      packagePath,
      `${JSON.stringify(packageJson, null, 2)}\n`,
      "utf8"
    );
  }

  async installRequired(_packageManager = "npm"): Promise<void> {
    // Keep library use deterministic and network-free. The CLI records the dependency
    // Requirements; callers can run their preferred package manager afterwards.
    await this.writeRequired();
  }
}

/** Angular registry installer with the same public constructor and install methods as Fumadocs. */
export class FumadocsComponentInstaller {
  constructor(
    private readonly connector: RegistryConnector,
    private readonly config: LoadedConfig,
    private readonly cwd = process.cwd()
  ) {}

  async install(name: string, subRegistry?: string): Promise<InstallResult> {
    const component = await this.resolveComponent(name, subRegistry);
    const files = component.files.map((file) => this.resolveFile(file));
    const written = await applyScaffold(files, {
      cwd: this.cwd,
      overwrite: true,
    });
    const dependencies = new DependencyPlan(
      component.dependencies ?? [],
      [],
      this.cwd
    );
    return { component, deps: () => dependencies, written };
  }

  async installInteractive(name: string, subRegistry?: string): Promise<void> {
    const result = await this.install(name, subRegistry);
    await result.deps().writeRequired();
  }

  private async resolveComponent(
    name: string,
    subRegistry?: string
  ): Promise<ComponentRegistryEntry> {
    if (this.connector.getComponent) {
      return this.connector.getComponent(name, subRegistry);
    }
    if (this.connector.get) {
      return this.connector.get(name, subRegistry);
    }
    const registry = this.connector.registry ?? builtInRegistry;
    const component = registry.components.find((entry) => entry.name === name);
    if (!component) {
      throw new Error(`Unknown ngxdocs registry component: ${name}`);
    }
    return component;
  }

  private resolveFile(file: ScaffoldFile): ScaffoldFile {
    const directories = {
      "<base>": this.config.baseDir,
      "<components>": this.withBase(this.config.aliases.componentsDir),
      "<css>": this.withBase(this.config.aliases.cssDir),
      "<layout>": this.withBase(this.config.aliases.layoutDir),
      "<lib>": this.withBase(this.config.aliases.libDir),
      "<ui>": this.withBase(this.config.aliases.uiDir),
    };
    let { path } = file;
    for (const [token, replacement] of Object.entries(directories)) {
      path = path.replace(token, replacement);
    }
    return { ...file, path: path.replace(/^\.\//, "") };
  }

  private withBase(directory: string): string {
    const clean = directory.replace(/^\.\//, "");
    if (
      !this.config.baseDir ||
      clean === this.config.baseDir ||
      clean.startsWith(`${this.config.baseDir}/`)
    ) {
      return clean;
    }
    return `${this.config.baseDir}/${clean}`;
  }
}

/** Angular-branded alias for new integrations. */
export { FumadocsComponentInstaller as NgxdocsComponentInstaller };
