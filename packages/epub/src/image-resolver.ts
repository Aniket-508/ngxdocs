import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Resolve an image source to a URL that `epub-gen-memory` can embed. */
export function resolveImageSrc(
  src: string,
  pageDir: string,
  publicDir: string
): string | undefined {
  if (src.startsWith("file://")) {
    return src;
  }
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  if (src.startsWith("data:")) {
    return src;
  }
  if (src.startsWith("//")) {
    return `https:${src}`;
  }

  if (src.startsWith("/")) {
    const resolved = path.join(publicDir, src.slice(1));
    if (fs.existsSync(resolved)) {
      return pathToFileURL(resolved).href;
    }
  }

  const resolved = path.resolve(pageDir, src);
  if (fs.existsSync(resolved)) {
    return pathToFileURL(resolved).href;
  }
  return undefined;
}
