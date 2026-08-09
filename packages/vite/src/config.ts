import { findClosestPackageJson, readJson } from "@ngxdocs/shared";
import type { PackageJson } from "@ngxdocs/shared";

export interface NgxdocsViteConfig {
  optimizeDeps: {
    include: string[];
    exclude: string[];
  };
  ssr: {
    noExternal: string[];
  };
  resolve: {
    dedupe: string[];
  };
}

export interface GetConfigOptions {
  root: string;
}

const ANGULAR_SINGLETONS = [
  "@angular/common",
  "@angular/core",
  "@angular/forms",
  "@angular/router",
  "rxjs",
];

export async function getConfig(
  options: GetConfigOptions
): Promise<NgxdocsViteConfig> {
  const packageJsonPath = await findClosestPackageJson(options.root);
  if (!packageJsonPath) {
    return emptyConfig();
  }

  const pkg = await readJson<PackageJson>(packageJsonPath).catch(
    (error: unknown) => {
      throw new Error(`Unable to read ${packageJsonPath}`, { cause: error });
    }
  );
  const dependencies = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ]);
  const frameworkPackages = [...dependencies]
    .filter(
      (name) => name.startsWith("@ngxdocs/") || name.startsWith("ngxdocs-")
    )
    .sort();

  return {
    optimizeDeps: {
      exclude: frameworkPackages,
      include: [],
    },
    resolve: {
      dedupe: ANGULAR_SINGLETONS.filter((name) => dependencies.has(name)),
    },
    ssr: {
      noExternal: frameworkPackages,
    },
  };
}

function emptyConfig(): NgxdocsViteConfig {
  return {
    optimizeDeps: { exclude: [], include: [] },
    resolve: { dedupe: [] },
    ssr: { noExternal: [] },
  };
}
