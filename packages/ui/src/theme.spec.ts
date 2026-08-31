import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

describe("Spartan-compatible theme preset", () => {
  it("maps the complete semantic theme into Ngxdocs and Tailwind tokens", async () => {
    const css = await readFile(
      resolve(process.cwd(), "packages/ui/css/spartan.css"),
      "utf8"
    );

    expect(css).toContain("--bg: var(--background)");
    expect(css).toContain("--bg-elevated: var(--card)");
    expect(css).toContain("--brand: var(--primary)");
    expect(css).toContain("--code-bg: var(--muted)");
    expect(css).toContain("--radius-lg: var(--radius)");
    expect(css).toContain("--color-fd-background: var(--background)");
    expect(css).toContain("--color-fd-primary: var(--primary)");
  });
});
