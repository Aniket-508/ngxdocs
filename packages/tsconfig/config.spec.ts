import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const readConfig = async (name: string) =>
  JSON.parse(await readFile(resolve(import.meta.dirname, name), "utf8"));

describe("@ngxdocs/tsconfig", () => {
  it("ships strict base, Analog, Angular library, and Node presets", async () => {
    const [base, analog, library, node] = await Promise.all([
      readConfig("base.json"),
      readConfig("analog.json"),
      readConfig("angular-library.json"),
      readConfig("node.json"),
    ]);
    expect(base.compilerOptions).toMatchObject({
      isolatedModules: true,
      moduleResolution: "bundler",
      preserveWatchOutput: true,
      strict: true,
      strictNullChecks: true,
    });
    expect(analog.angularCompilerOptions.strictTemplates).toBe(true);
    expect(analog.compilerOptions.noEmit).toBe(false);
    expect(library.angularCompilerOptions.compilationMode).toBe("partial");
    expect(node.compilerOptions).toMatchObject({
      module: "NodeNext",
      types: ["node"],
    });
  });

  it("exports every preset and is consumed by the Analog docs app", async () => {
    const [manifest, appConfig] = await Promise.all([
      readConfig("package.json"),
      JSON.parse(
        await readFile(
          resolve(import.meta.dirname, "../../apps/docs/tsconfig.json"),
          "utf8"
        )
      ),
    ]);
    expect(Object.keys(manifest.exports)).toEqual([
      "./base.json",
      "./analog.json",
      "./angular-library.json",
      "./node.json",
      "./package.json",
    ]);
    expect(appConfig.extends).toContain("@ngxdocs/tsconfig/analog.json");
  });
});
