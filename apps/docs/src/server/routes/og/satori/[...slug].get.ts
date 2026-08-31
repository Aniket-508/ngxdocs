import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

import { generateOgImageResponse } from "@ngxdocs/base-ui/og";
import type { SatoriOgFont } from "@ngxdocs/base-ui/og";
import { defineEventHandler, getRouterParam } from "h3";

import { resolveOgPage } from "../../../utils/og-page";

let fontPromise: Promise<readonly SatoriOgFont[]> | undefined;
const require = createRequire(import.meta.url);
const interBoldPath =
  require.resolve("@fontsource/inter/files/inter-latin-700-normal.woff");

export default defineEventHandler(async (event) => {
  const page = resolveOgPage(getRouterParam(event, "slug"));
  const response = await generateOgImageResponse({
    ...page,
    fonts: await loadFonts(),
  });
  if (page.found) {
    return response;
  }
  return new Response(await response.arrayBuffer(), {
    headers: response.headers,
    status: 404,
  });
});

function loadFonts(): Promise<readonly SatoriOgFont[]> {
  fontPromise ??= readFile(interBoldPath).then((bytes) => {
    const data = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    return [
      {
        data,
        name: "Inter",
        style: "normal" as const,
        weight: 700 as const,
      },
    ];
  });
  return fontPromise;
}
