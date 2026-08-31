import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { generateOgImageResponse as generateSatoriImage } from "../og/src/index";
import { generateOgImageResponse as generateTakumiImage } from "../og/takumi/src/index";

describe("OG image adapters", () => {
  it("renders an encoded WebP card with Takumi", async () => {
    const response = await generateTakumiImage({
      description: "Angular-native documentation",
      title: "Ngxdocs",
    });
    const bytes = new Uint8Array(await response.arrayBuffer());

    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("RIFF");
  });

  it("requires an explicit font for deterministic Satori rendering", async () => {
    await expect(
      generateSatoriImage({ fonts: [], title: "Ngxdocs" })
    ).rejects.toThrow("requires at least one font");
  });

  it("renders an encoded PNG card with Satori and Resvg", async () => {
    const font = await readFile(
      resolve(
        import.meta.dirname,
        "../../../apps/docs/node_modules/@fontsource/inter/files/inter-latin-700-normal.woff"
      )
    );
    const response = await generateSatoriImage({
      fonts: [{ data: font, name: "Inter", weight: 700 }],
      title: "Ngxdocs",
    });
    const bytes = new Uint8Array(await response.arrayBuffer());

    expect(response.headers.get("content-type")).toBe("image/png");
    expect(bytes.slice(0, 4)).toEqual([137, 80, 78, 71]);
  });
});
