import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createShadcnDocs, formatAddCommand } from "./index";
import { snippetTitle } from "../rsc/src/index";

describe("Angular component registry", () => {
  it("recursively expands local dependencies into manual installation snippets", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ngxdocs-registry-"));
    await writeFile(join(directory, "registry.json"), JSON.stringify({ items: [] }));
    await writeFile(
      join(directory, "card.json"),
      JSON.stringify({
        name: "card",
        dependencies: ["@angular/cdk"],
        registryDependencies: ["button"],
        files: [{ type: "registry:component", path: "card.ts", content: "export class Card {}" }],
      }),
    );
    await writeFile(
      join(directory, "button.json"),
      JSON.stringify({
        name: "button",
        files: [{ type: "registry:ui", path: "button.ts", content: "export class Button {}" }],
      }),
    );

    const snippets = await createShadcnDocs({
      registryPath: join(directory, "registry.json"),
    }).getManualInstallation({ name: "card" });
    expect(snippets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "dependencies", dependencies: ["@angular/cdk"] }),
        expect.objectContaining({ kind: "file", path: "src/app/components/card.ts" }),
        expect.objectContaining({ kind: "file", path: "src/app/components/ui/button.ts" }),
      ]),
    );
  });

  it("formats copy-owned Angular CLI commands", () => {
    expect(formatAddCommand(["tabs"]).pnpm).toBe("pnpm dlx @ngxdocs/cli add tabs");
  });

  it("maps installation snippets to Angular project filenames", () => {
    expect(
      snippetTitle({
        kind: "file",
        path: "src/app/components/card.ts",
        title: "card.ts",
        lang: "ts",
        code: "export class Card {}",
      }),
    ).toBe("src/app/components/card.ts");
    expect(snippetTitle({ kind: "cssVars", lang: "css", code: ":root {}" })).toBe("styles.css");
  });
});
