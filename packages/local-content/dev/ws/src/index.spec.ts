import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createLocalSource } from "@ngxdocs/local-content";
import { DevClient } from "@ngxdocs/local-content/dev/ws/react";
import { startDevServer } from "@ngxdocs/local-content/dev/ws/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEV_SERVER_ENV_NAMES,
  DEV_SERVER_PATH,
  connectDevServer,
  decodeDevClientEvent,
  decodeDevEvent,
  encodeDevClientEvent,
  encodeDevEvent,
  getDevServerUrlFromEnv,
  setDevServerUrlInEnv,
  watchWithDevServer,
} from "./index";
import type { DevServerEvent } from "./index";

const originalEnv = Object.fromEntries(
  DEV_SERVER_ENV_NAMES.map((name) => [name, process.env[name]])
);

afterEach(() => {
  for (const name of DEV_SERVER_ENV_NAMES) {
    const value = originalEnv[name];
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
});

describe("local-content standalone development protocol", () => {
  it("round-trips client and server events", () => {
    const client = {
      dir: "/docs",
      includes: ["**/*.md"],
      type: "watch-dir",
    } as const;
    const server: DevServerEvent = {
      absolutePath: "/docs/index.md",
      event: "change",
      timestamp: 1,
      type: "change",
    };
    expect(decodeDevClientEvent(encodeDevClientEvent(client))).toEqual(client);
    expect(decodeDevEvent(encodeDevEvent(server))).toEqual(server);
    expect(decodeDevEvent("not-json")).toBeUndefined();
    expect(DEV_SERVER_PATH).toBe("/_fumadocs_local_md");
  });

  it("publishes the URL under every compatible environment name", () => {
    setDevServerUrlInEnv("ws://127.0.0.1:8000/_fumadocs_local_md");
    expect(getDevServerUrlFromEnv()).toBe(
      "ws://127.0.0.1:8000/_fumadocs_local_md"
    );
    for (const name of DEV_SERVER_ENV_NAMES) {
      expect(process.env[name]).toBe("ws://127.0.0.1:8000/_fumadocs_local_md");
    }
  });

  it("starts a WebSocket server and invalidates a connected source", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ngxdocs-local-content-ws-"));
    await writeFile(join(dir, "index.md"), "Home");
    const source = createLocalSource({
      dir,
      integration: {
        include: ["**/*.md"],
        async parse(file) {
          return { data: await file.read(), type: "page" };
        },
      },
    });
    const invalidate = vi.spyOn(source, "invalidateFile");
    const handle = await startDevServer({ port: 0 });
    const unsubscribe = await watchWithDevServer(source, { url: handle.url });
    try {
      for (
        let attempt = 0;
        attempt < 30 && invalidate.mock.calls.length === 0;
        attempt++
      ) {
        handle.watcher.emit("all", "change", join(dir, "index.md"));
        await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      }
      expect(invalidate).toHaveBeenCalledWith(join(dir, "index.md"));
      expect(handle.url).toContain(`:${handle.port}${DEV_SERVER_PATH}`);
    } finally {
      unsubscribe();
      connectDevServer(handle.url).close();
      await handle.close();
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("exports the Angular development client from the React-compatible path", () => {
    expect(DevClient).toBeTypeOf("function");
  });
});
