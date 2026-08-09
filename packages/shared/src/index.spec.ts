import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  commonComponents,
  compilePackageTranslations,
  escapeXml,
  findClosestPackageJson,
  findSlotComponents,
  normalizePath,
  packageDependencyNames,
  readJson,
  walkFiles,
} from "./index.js";

describe("shared build utilities", () => {
  it("walks deterministically and locates the closest package manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-shared-"));
    await mkdir(join(root, "src", "nested"), { recursive: true });
    await writeFile(join(root, "package.json"), '{"name":"fixture"}');
    await writeFile(join(root, "src", "z.md"), "z");
    await writeFile(join(root, "src", "nested", "a.md"), "a");
    await writeFile(join(root, "src", "skip.ts"), "export {};");

    const files = await walkFiles(join(root, "src"), { extensions: ["md"] });
    expect(files.map((file) => normalizePath(file).slice(root.length))).toEqual(
      ["/src/nested/a.md", "/src/z.md"]
    );
    expect(await findClosestPackageJson(join(root, "src", "nested"))).toBe(
      join(root, "package.json")
    );
    expect(await readJson(join(root, "package.json"))).toEqual({
      name: "fixture",
    });
  });

  it("normalizes package dependencies and XML", () => {
    expect(
      packageDependencyNames({
        dependencies: { a: "1" },
        devDependencies: { b: "1" },
        peerDependencies: { c: "1" },
      })
    ).toEqual(new Set(["a", "b", "c"]));
    expect(escapeXml('<a title="x&y">')).toBe(
      "&lt;a title=&quot;x&amp;y&quot;&gt;"
    );
  });

  it("discovers Angular layout slots and keeps common registry components", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-registry-"));
    await mkdir(join(root, "layouts", "docs", "slots"), { recursive: true });
    await writeFile(
      join(root, "layouts", "docs", "slots", "sidebar.ts"),
      "export {};"
    );
    await expect(findSlotComponents(root)).resolves.toEqual([
      {
        files: [
          {
            path: "layouts/docs/slots/sidebar.ts",
            target: "<dir>/docs/slots/sidebar.ts",
            type: "layout",
          },
        ],
        name: "slots/docs/sidebar",
        unlisted: true,
      },
    ]);
    expect(commonComponents.map(({ name }) => name)).toEqual([
      "urls",
      "classes",
      "toc",
    ]);
  });

  it("generates deterministic Angular translation key types and JSON", async () => {
    const root = await mkdtemp(join(tmpdir(), "ngxdocs-translations-"));
    await mkdir(join(root, "src"));
    await writeFile(
      join(root, "src", "messages.ts"),
      'const a = $localize`:Label@@search.empty:Empty`;\ntranslate("dialog.close");'
    );
    await expect(
      compilePackageTranslations({
        cwd: root,
        extraKeys: ["search.placeholder"],
      })
    ).resolves.toEqual(["dialog.close", "search.empty", "search.placeholder"]);
    expect(
      await readFile(join(root, "src/.translations/keys.json"), "utf8")
    ).toContain('"search.empty"');
    expect(
      await readFile(join(root, "src/.translations/index.ts"), "utf8")
    ).toContain("export type TranslationKey");
  });
});
