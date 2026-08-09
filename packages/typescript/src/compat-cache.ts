import { rm } from "node:fs/promises";

import { createFileSystemGeneratorCache } from "./cache/fs-cache.js";
import type { Cache } from "./cache/index.js";

export class MemoryDocCache implements Cache {
  private readonly values = new Map<string, unknown>();

  read(key: string): unknown | undefined {
    return this.values.get(key);
  }

  write(key: string, value: unknown): void {
    this.values.set(key, value);
  }

  clear(): void {
    this.values.clear();
  }
}

export class FileSystemDocCache implements Cache {
  private readonly cache: Cache;

  constructor(
    private readonly directory = ".ngxdocs/cache/typescript",
    _version = 1
  ) {
    this.cache = createFileSystemGeneratorCache(directory);
  }

  read(key: string): unknown | undefined | Promise<unknown | undefined> {
    return this.cache.read(key);
  }

  write(key: string, value: unknown): void | Promise<void> {
    return this.cache.write(key, value);
  }

  clear(): Promise<void> {
    return rm(this.directory, { force: true, recursive: true });
  }
}
