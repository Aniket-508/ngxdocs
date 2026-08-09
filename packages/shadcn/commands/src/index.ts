export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";
export type PackageManagerCommands = Record<PackageManager, string>;

export function formatAddCommand(
  components: readonly string[]
): PackageManagerCommands {
  const list = components.join(" ");
  return {
    bun: `bunx @ngxdocs/cli add ${list}`,
    npm: `npx @ngxdocs/cli add ${list}`,
    pnpm: `pnpm dlx @ngxdocs/cli add ${list}`,
    yarn: `yarn dlx @ngxdocs/cli add ${list}`,
  };
}

export function formatInstallCommand(
  packages: readonly string[],
  dev = false
): PackageManagerCommands {
  const list = packages.join(" ");
  return {
    bun: `bun add${dev ? " -d" : ""} ${list}`,
    npm: `npm install${dev ? " -D" : ""} ${list}`,
    pnpm: `pnpm add${dev ? " -D" : ""} ${list}`,
    yarn: `yarn add${dev ? " -D" : ""} ${list}`,
  };
}

export function isLocalRegistryDependency(dependency: string): boolean {
  return !/^https?:\/\//.test(dependency);
}
