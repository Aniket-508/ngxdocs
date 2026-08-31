import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { snippetTitle } from "../snippets/src/index";
import { createSpartanDocs, formatAddCommand } from "./index";

describe("Angular component registry", () => {
  it("recursively expands local dependencies into manual installation snippets", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ngxdocs-registry-"));
    await writeFile(
      join(directory, "registry.json"),
      JSON.stringify({ items: [] })
    );
    await writeFile(
      join(directory, "card.json"),
      JSON.stringify({
        dependencies: ["@angular/cdk"],
        files: [
          {
            content: "export class Card {}",
            path: "card.ts",
            type: "registry:component",
          },
        ],
        name: "card",
        registryDependencies: ["button"],
      })
    );
    await writeFile(
      join(directory, "button.json"),
      JSON.stringify({
        files: [
          {
            content: "export class Button {}",
            path: "button.ts",
            type: "registry:ui",
          },
        ],
        name: "button",
      })
    );

    const snippets = await createSpartanDocs({
      registryPath: join(directory, "registry.json"),
    }).getManualInstallation({ name: "card" });
    expect(snippets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dependencies: ["@angular/cdk"],
          kind: "dependencies",
        }),
        expect.objectContaining({
          kind: "file",
          path: "src/app/components/card.ts",
        }),
        expect.objectContaining({
          kind: "file",
          path: "src/app/components/ui/button.ts",
        }),
      ])
    );
  });

  it("formats copy-owned Angular CLI commands", () => {
    expect(formatAddCommand(["tabs"]).pnpm).toBe(
      "pnpm dlx @ngxdocs/cli add tabs"
    );
  });

  it("maps installation snippets to Angular project filenames", () => {
    expect(
      snippetTitle({
        code: "export class Card {}",
        kind: "file",
        lang: "ts",
        path: "src/app/components/card.ts",
        title: "card.ts",
      })
    ).toBe("src/app/components/card.ts");
    expect(
      snippetTitle({ code: ":root {}", kind: "cssVars", lang: "css" })
    ).toBe("styles.css");
  });
});
