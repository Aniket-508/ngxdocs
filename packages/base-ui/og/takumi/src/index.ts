import { createOgImageElement } from "ngxdocs-core";
import type { OgImageOptions } from "ngxdocs-core";
import { render } from "takumi-js";
import type { Font, RenderInput, RenderOptions } from "takumi-js";

export type TakumiOgFormat = "png" | "webp";

export interface TakumiOgImageOptions extends OgImageOptions {
  readonly format?: TakumiOgFormat;
  readonly fonts?: readonly Font[];
  readonly quality?: number;
  readonly lossless?: boolean;
  readonly cacheControl?: string;
}

export async function renderOgImage(
  options: TakumiOgImageOptions
): Promise<Uint8Array<ArrayBuffer>> {
  const format = options.format ?? "webp";
  const renderOptions = {
    format,
    height: options.height ?? 630,
    ...(options.fonts ? { fonts: [...options.fonts] } : {}),
    ...(format === "webp"
      ? {
          lossless: options.lossless ?? false,
          quality: options.quality ?? 88,
        }
      : {}),
    width: options.width ?? 1200,
  } as RenderOptions;
  const image = await render(
    createOgImageElement(options) as RenderInput,
    renderOptions
  );
  return Uint8Array.from(image);
}

export async function generateOgImageResponse(
  options: TakumiOgImageOptions
): Promise<Response> {
  const format = options.format ?? "webp";
  const image = await renderOgImage(options);
  return new Response(Uint8Array.from(image), {
    headers: {
      "cache-control":
        options.cacheControl ??
        "public, max-age=86400, stale-while-revalidate=604800",
      "content-type": format === "webp" ? "image/webp" : "image/png",
    },
  });
}

export { ImageResponse } from "takumi-js/response";
export {
  createOgImageElement,
  type OgImageElement,
  type OgImageOptions,
} from "ngxdocs-core";
