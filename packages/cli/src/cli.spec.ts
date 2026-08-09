import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  createOrLoadConfig,
  getDefaultConfig,
  initConfig,
} from "../config/src/index";
import { FumadocsComponentInstaller } from "../registry/installer/src/index";
import {
  auditDocs,
  builtInRegistry,
  componentRegistry,
  createComponentPlan,
  createInitPlan,
  createRegistryPlan,
  diffScaffold,
  evaluateDocs,
  fetchComponentRegistry,
  updateComponents,
} from "./index";

describe("ngxdocs CLI plans", () => {
  it("creates a framework-aware initialization plan", () => {
    const plan = createInitPlan({ brand: "Acme", localSearch: true });
    expect(plan.map((file) => file.path)).toContain(
      "src/app/ngxdocs.config.ts"
    );
    expect(plan[0].content).toContain("provideAnalogDocs");
    expect(plan[1].content).toContain("Acme");
  });

  it("installs registered Angular component wrappers", () => {
    expect(componentRegistry).toContain("tabs");
    const [file] = createComponentPlan(["callout"]);
    expect(file.path.endsWith("callout.ts")).toBe(true);
    expect(file.content).toContain("Callout");
  });

  it("covers the complete ngxdocs component registry", () => {
    expect(componentRegistry).toEqual(
      expect.arrayContaining([
        "banner",
        "dynamic-code-block",
        "image-zoom",
        "page-actions",
        "toc",
      ])
    );
    expect(
      createRegistryPlan(["image-zoom"], builtInRegistry)[0].content
    ).toContain("ImageZoom");
  });

  it("loads remote registries and validates their shape", async () => {
    const request = vi.fn(async () => Response.json(builtInRegistry));
    await expect(
      fetchComponentRegistry("https://registry.example.com", { fetch: request })
    ).resolves.toMatchObject({
      components: expect.any(Array),
      version: 1,
    });
  });

  it("diffs and updates installed component files", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ngxdocs-cli-"));
    const [file] = createRegistryPlan(["callout"]);
    await writeFile(join(cwd, "existing.txt"), "old");
    expect((await diffScaffold([file], { cwd }))[0].status).toBe("create");
    const result = await updateComponents(["callout"], builtInRegistry, {
      cwd,
    });
    expect(result.written).toHaveLength(1);
    expect((await diffScaffold([file], { cwd }))[0].status).toBe("unchanged");
  });

  it("creates, persists, and reloads the reference-compatible CLI config", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ngxdocs-cli-config-"));
    await mkdir(join(cwd, "src"));
    await writeFile(
      join(cwd, "package.json"),
      JSON.stringify({ devDependencies: { "@analogjs/platform": "latest" } })
    );
    await writeFile(join(cwd, "vite.config.ts"), "export default {};");

    const defaults = await getDefaultConfig(cwd);
    expect(defaults).toMatchObject({
      baseDir: "src",
      framework: "analog",
      uiLibrary: "spartan",
    });
    const file = join(cwd, "config", "cli.json");
    await expect(initConfig(file)).resolves.toMatchObject({
      framework: "analog",
    });
    await expect(initConfig(file)).resolves.toBeUndefined();
    await expect(createOrLoadConfig(file)).resolves.toMatchObject({
      aliases: { componentsDir: "./app/components" },
    });
  });

  it("installs registry components through the public installer secondary", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ngxdocs-cli-installer-"));
    await writeFile(join(cwd, "package.json"), "{}\n");
    const config = await getDefaultConfig(cwd);
    const installer = new FumadocsComponentInstaller(
      {
        getComponent: async () => ({
          dependencies: ["ngxdocs-ui"],
          files: [
            {
              content: "export class Callout {}\n",
              path: "<components>/docs/callout.ts",
            },
          ],
          name: "callout",
        }),
      },
      { ...config, baseDir: "src" },
      cwd
    );

    const result = await installer.install("callout");
    expect(result.written[0]).toBe(
      join(cwd, "src/app/components/docs/callout.ts")
    );
    expect(result.deps().hasRequired()).toBe(true);
    await result.deps().writeRequired();
    expect(await readFile(join(cwd, "package.json"), "utf8")).toContain(
      '"ngxdocs-ui": "latest"'
    );
  });

  it("audits documentation quality across SEO, accessibility, links, and security", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ngxdocs-audit-"));
    await mkdir(join(cwd, "src", "content"), { recursive: true });
    await writeFile(
      join(cwd, "src", "content", "intro.md"),
      "---\ntitle: Intro\ndescription: Start here.\n---\n\n# Intro\n\nA compact but useful introduction with enough words to explain the feature clearly and safely to documentation readers today."
    );
    await expect(auditDocs({ root: cwd })).resolves.toMatchObject({
      pages: 1,
      valid: true,
    });
  });

  it("evaluates docs through a provider-independent AI callback", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ngxdocs-eval-"));
    await mkdir(join(cwd, "src", "content"), { recursive: true });
    await writeFile(
      join(cwd, "src", "content", "intro.md"),
      "# Intro\n\nClear setup steps."
    );
    const report = await evaluateDocs({
      evaluator: async () => ({ reasoning: "Clear and direct.", score: 92 }),
      root: cwd,
      tests: [
        {
          category: "clarity",
          id: "clarity",
          name: "Clarity",
          prompt: "Check clarity",
        },
      ],
    });
    expect(report).toMatchObject({
      passed: 1,
      score: 92,
      totalPages: 1,
      totalTests: 1,
    });
  });
});
