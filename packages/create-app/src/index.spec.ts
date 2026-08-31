import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { ai } from "../plugins/ai/src/index";
import { analogUseSrc } from "../plugins/analog-use-src/src/index";
import { analogUseTakumi } from "../plugins/analog-use-takumi/src/index";
import { biome } from "../plugins/biome/src/index";
import { eslint } from "../plugins/eslint/src/index";
import { oramaCloud } from "../plugins/orama-cloud/src/index";
import { oxlint } from "../plugins/oxlint/src/index";
import {
  create,
  createNgxdocsApp,
  createProjectPlan,
  validateProjectName,
} from "./index";
import type { TemplatePlugin } from "./index";

const temporary: string[] = [];
afterEach(async () =>
  Promise.all(
    temporary
      .splice(0)
      .map((path) => rm(path, { force: true, recursive: true }))
  )
);

describe("create-ngxdocs-app", () => {
  it("plans the Analog template matrix with synchronized versions", () => {
    const plan = createProjectPlan({
      name: "angular-docs",
      packageManager: "bun",
      template: "api",
    });
    expect(plan.files.map((file) => file.path)).toContain("vite.config.ts");
    expect(
      plan.files.find((file) => file.path === "package.json")?.content
    ).toContain("@analogjs/platform");
    expect(plan.installCommand).toEqual(["bun", "install"]);
    expect(() => validateProjectName("Bad Name")).toThrow(/Project name/);
  });

  it("writes a ready project without installing", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "create-ngxdocs-"));
    temporary.push(cwd);
    const plan = await createNgxdocsApp({
      cwd,
      name: "docs",
      template: "blog",
    });
    expect(
      await readFile(join(plan.directory, "src/content/index.md"), "utf8")
    ).toContain("Welcome to the blog");
  });

  it("runs the reference plugin lifecycle in template/package/readme/write order", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "create-ngxdocs-plugins-"));
    temporary.push(cwd);
    const events: string[] = [];
    const plugin: TemplatePlugin = {
      async afterWrite() {
        events.push("afterWrite");
        await import("node:fs/promises").then(({ writeFile }) =>
          writeFile(join(this.appDir, "plugin-ready.txt"), this.template.value)
        );
      },
      packageJson(packageJson) {
        events.push("packageJson");
        return {
          ...packageJson,
          scripts: { ...packageJson.scripts, inspect: "ng version" },
        };
      },
      readme(content) {
        events.push("readme");
        return `${content}\nPlugin ready.\n`;
      },
      template(info) {
        events.push("template");
        return { ...info, appDir: "src" };
      },
    };

    await create({
      outputDir: join(cwd, "docs"),
      plugins: [plugin],
      template: "docs",
    });

    expect(events).toEqual(["template", "packageJson", "readme", "afterWrite"]);
    expect(await readFile(join(cwd, "docs", "package.json"), "utf8")).toContain(
      "inspect"
    );
    expect(await readFile(join(cwd, "docs", "README.md"), "utf8")).toContain(
      "Plugin ready"
    );
    expect(
      await readFile(join(cwd, "docs", "src", "plugin-ready.txt"), "utf8")
    ).toBe("docs");
  });

  it("ships functional Angular equivalents for every built-in plugin export", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "create-ngxdocs-builtins-"));
    temporary.push(cwd);
    const logs: string[] = [];
    await createNgxdocsApp({
      cwd,
      log: (message) => logs.push(message),
      name: "handbook",
      plugins: [
        analogUseSrc(),
        eslint(),
        biome(),
        oxlint(),
        analogUseTakumi(),
        oramaCloud(),
        ai("openrouter"),
      ],
    });

    const destination = join(cwd, "handbook");
    const packageJson = JSON.parse(
      await readFile(join(destination, "package.json"), "utf8")
    );
    expect(packageJson.scripts).toMatchObject({
      format: "biome format --write .",
      lint: "oxlint",
    });
    expect(packageJson.dependencies).toMatchObject({
      "@orama/core": "latest",
      ai: "latest",
      "takumi-js": "latest",
    });
    expect(await readFile(join(destination, ".env.local"), "utf8")).toContain(
      "OPENROUTER_API_KEY"
    );
    expect(
      await readFile(join(destination, "scripts", "sync-content.mjs"), "utf8")
    ).toContain("OramaCloud");
    expect(logs).toEqual(
      expect.arrayContaining([
        "Configured ESLint",
        "Configured Biome",
        "Configured Oxlint",
      ])
    );
  });
});
