import { renderAsync } from "@resvg/resvg-js";
import {
  createOgImageElement,
  generateOgSvg as generateFallbackOgSvg,
} from "ngxdocs-core";
import type { OgImageOptions } from "ngxdocs-core";
import satori from "satori";
import type { Font } from "satori";

export type SatoriOgFont = Font;

export interface SatoriOgImageOptions extends OgImageOptions {
  /** Satori requires at least one TTF, OTF, or WOFF font. */
  readonly fonts: readonly SatoriOgFont[];
  readonly cacheControl?: string;
}

export async function renderOgSvg(
  options: SatoriOgImageOptions
): Promise<string> {
  const width = options.width ?? 1200;
  const height = options.height ?? 630;
  if (options.fonts.length === 0) {
    throw new Error("Satori OG rendering requires at least one font");
  }

  return satori(createOgImageElement(options) as Parameters<typeof satori>[0], {
    fonts: [...options.fonts],
    height,
    width,
  });
}

export async function renderOgImage(
  options: SatoriOgImageOptions
): Promise<Uint8Array<ArrayBuffer>> {
  const svg = await renderOgSvg(options);
  const rendered = await renderAsync(svg, {
    fitTo: { mode: "original" },
    font: { loadSystemFonts: false },
  });
  return Uint8Array.from(rendered.asPng());
}

export async function generateOgImageResponse(
  options: SatoriOgImageOptions
): Promise<Response> {
  const image = await renderOgImage(options);
  return new Response(Uint8Array.from(image), {
    headers: {
      "cache-control":
        options.cacheControl ??
        "public, max-age=86400, stale-while-revalidate=604800",
      "content-type": "image/png",
    },
  });
}

/** SVG-only fallback that does not require a font or native rasterizer. */
export const generateOgSvg = generateFallbackOgSvg;
export {
  createOgImageElement,
  type OgImageElement,
  type OgImageOptions,
} from "ngxdocs-core";
