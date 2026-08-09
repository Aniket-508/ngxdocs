import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { z } from "zod";

const frameworks = [
  "analog",
  "angular",
  "next",
  "astro",
  "waku",
  "react-router",
  "tanstack-start",
] as const;

export type Framework = (typeof frameworks)[number];

const defaultAliases = {
  componentsDir: "./app/components",
  cssDir: "./styles",
  layoutDir: "./app/layouts",
  libDir: "./app/lib",
  uiDir: "./app/components/ui",
};

async function pathExists(path: string): Promise<boolean> {
  return access(path)
    .then(() => true)
    .catch(() => false);
}

async function detectFramework(cwd: string): Promise<Framework> {
  if (
    (await pathExists(resolve(cwd, "analog.config.ts"))) ||
    (await pathExists(resolve(cwd, "vite.config.ts")))
  ) {
    try {
      const packageJson = JSON.parse(
        await readFile(resolve(cwd, "package.json"), "utf8")
      ) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      if (
        packageJson.dependencies?.["@analogjs/platform"] ||
        packageJson.devDependencies?.["@analogjs/platform"]
      ) {
        return "analog";
      }
    } catch {
      // A missing or malformed package manifest falls through to Angular detection.
    }
  }
  if (await pathExists(resolve(cwd, "angular.json"))) {
    return "angular";
  }
  return "analog";
}

/** Create the CLI configuration schema with workspace-aware Angular defaults. */
export async function createConfigSchema(cwd = process.cwd()) {
  const framework = await detectFramework(cwd);
  const baseDir = (await pathExists(resolve(cwd, "src"))) ? "src" : "";

  return z.object({
    $schema: z
      .string()
      .default("node_modules/@ngxdocs/cli/schema.json")
      .optional(),
    aliases: z
      .object({
        componentsDir: z.string().default(defaultAliases.componentsDir),
        cssDir: z.string().default(defaultAliases.cssDir),
        layoutDir: z.string().default(defaultAliases.layoutDir),
        libDir: z.string().default(defaultAliases.libDir),
        uiDir: z.string().default(defaultAliases.uiDir),
      })
      .default(defaultAliases),
    baseDir: z.string().default(baseDir),
    commands: z
      .object({
        /** Command used to format installed source files. */
        format: z.string().optional(),
      })
      .default({}),
    framework: z.enum(frameworks).default(framework),
    uiLibrary: z
      .enum(["spartan", "base-ui", "angular-cdk", "material"])
      .default("spartan"),
  });
}

type ConfigSchema = Awaited<ReturnType<typeof createConfigSchema>>;

export type ConfigInput = z.input<ConfigSchema>;
export type LoadedConfig = z.output<ConfigSchema>;

export async function createOrLoadConfig(
  file = "./cli.json"
): Promise<LoadedConfig> {
  const created = await initConfig(file);
  if (created) {
    return created;
  }

  const content = await readFile(file, "utf8");
  const configSchema = await createConfigSchema(dirname(resolve(file)));
  return configSchema.parse(JSON.parse(content));
}

/** Write a default config and return `undefined` when the file already exists. */
export async function initConfig(
  file = "./cli.json"
): Promise<LoadedConfig | undefined> {
  if (await pathExists(file)) {
    return undefined;
  }

  const resolved = resolve(file);
  const config = await getDefaultConfig(dirname(resolved));
  await mkdir(dirname(resolved), { recursive: true });
  await writeFile(resolved, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  return config;
}

export async function getDefaultConfig(cwd?: string): Promise<LoadedConfig> {
  const schema = await createConfigSchema(cwd);
  return schema.parse({} satisfies ConfigInput);
}
