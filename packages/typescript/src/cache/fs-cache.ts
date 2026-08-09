import fs from "node:fs/promises";
import path from "node:path";

import type { Cache } from "./index.js";

export function createFileSystemGeneratorCache(dir: string): Cache {
  // Call `path.resolve` so Vercel NFT will include the cache directory in production.
  dir = path.resolve(dir);
  const initDirPromise = fs.mkdir(dir, { recursive: true }).catch(() => {
    // It fails on Vercel as of 2025 12 May, we can skip it
  });

  return {
    async read(hash) {
      try {
        return JSON.parse(
          await fs.readFile(path.join(dir, `${hash}.json`), "utf8")
        );
      } catch {
        return;
      }
    },
    async write(hash, data) {
      await initDirPromise;
      await fs.writeFile(path.join(dir, `${hash}.json`), JSON.stringify(data));
    },
  };
}
