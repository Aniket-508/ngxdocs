import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { isAbsolute, join, normalize, relative, resolve, sep } from "node:path";
import type { Duplex } from "node:stream";

import { watch } from "chokidar";
import type { FSWatcher } from "chokidar";
import { glob } from "tinyglobby";
import type { Plugin, ViteDevServer } from "vite";

export interface SourceFile {
  readonly path: string;
  readonly absolutePath: string;
  read(): Promise<string>;
}

export interface ParsedPage<Page> {
  type: "page";
  data: Page;
}

export interface ParsedMeta<Meta> {
  type: "meta";
  data: Meta;
}

export type ParsedFile<Page, Meta> = ParsedPage<Page> | ParsedMeta<Meta>;

export interface ContentIntegration<Page, Meta> {
  readonly include: readonly string[];
  parse(file: SourceFile): Promise<ParsedFile<Page, Meta> | undefined>;
}

export interface LocalContentFile<Page, Meta> {
  readonly type: "page" | "meta";
  readonly path: string;
  readonly absolutePath: string;
  readonly data: Page | Meta;
}

export interface StaticLocalSource<Page, Meta> {
  readonly files: readonly LocalContentFile<Page, Meta>[];
}

export interface DynamicLocalSource<Page, Meta> {
  files(): Promise<readonly LocalContentFile<Page, Meta>[]>;
  configure(loader: DynamicSourceLoader): void;
  subscribe(listener: () => void): () => void;
}

export interface DynamicSourceLoader {
  invalidate(): void;
}

export interface SourceOptions {
  baseDir?: string;
}

export interface LocalSourceConfig<Page, Meta> {
  dir: string;
  include?: readonly string[];
  integration: ContentIntegration<Page, Meta>;
  onError?: (error: unknown, file: string) => void;
}

export interface WatchableSource {
  readonly dir: string;
  readonly include: readonly string[];
  invalidateFile(file: string): void;
}

export interface LocalSource<Page, Meta> extends WatchableSource {
  staticSource(options?: SourceOptions): Promise<StaticLocalSource<Page, Meta>>;
  dynamicSource(options?: SourceOptions): DynamicLocalSource<Page, Meta>;
  invalidateAll(): void;
  /** @deprecated Prefer `watchWithDevServer` or `watchWithVite`. */
  devServer(url?: string): Promise<void>;
}

export interface LocalSourceEvent {
  type: "add" | "change" | "unlink";
  file: string;
}

export interface WatchLocalSourceOptions {
  onEvent?: (event: LocalSourceEvent) => void;
}

const CHUNK_SIZE = 100;

export function createSourceFile(
  path: string,
  absolutePath: string
): SourceFile {
  let content: Promise<string> | undefined;
  return {
    absolutePath,
    path,
    read: () => (content ??= readFile(absolutePath, "utf8")),
  };
}

export function createLocalSource<Page, Meta>(
  config: LocalSourceConfig<Page, Meta>
): LocalSource<Page, Meta> {
  const dir = resolve(config.dir);
  const include = [...(config.include ?? config.integration.include)];
  const parsedCache = new Map<string, ParsedFile<Page, Meta>>();
  const listeners = new Set<() => void>();
  const registeredLoaders = new Set<DynamicSourceLoader>();
  const staticCache = new Map<string, Promise<StaticLocalSource<Page, Meta>>>();

  const invalidate = () => {
    staticCache.clear();
    for (const loader of registeredLoaders) {
      loader.invalidate();
    }
    for (const listener of listeners) {
      listener();
    }
  };

  const parse = async (
    file: string
  ): Promise<ParsedFile<Page, Meta> | undefined> => {
    const absolutePath = resolve(dir, file);
    const cached = parsedCache.get(absolutePath);
    if (cached) {
      return cached;
    }
    try {
      const parsed = await config.integration.parse(
        createSourceFile(file, absolutePath)
      );
      if (parsed) {
        parsedCache.set(absolutePath, parsed);
      }
      return parsed;
    } catch (error) {
      parsedCache.delete(absolutePath);
      (config.onError ?? defaultErrorHandler)(error, file);
      return undefined;
    }
  };

  const createFiles = async (
    options: SourceOptions = {}
  ): Promise<readonly LocalContentFile<Page, Meta>[]> => {
    const names = await glob(include, { cwd: dir, onlyFiles: true });
    const out: LocalContentFile<Page, Meta>[] = [];
    for (let offset = 0; offset < names.length; offset += CHUNK_SIZE) {
      const chunk = names.slice(offset, offset + CHUNK_SIZE);
      const parsed = await Promise.all(chunk.map((file) => parse(file)));
      for (let index = 0; index < chunk.length; index++) {
        const result = parsed[index];
        if (!result) {
          continue;
        }
        const file = chunk[index];
        out.push({
          absolutePath: resolve(dir, file),
          data: result.data,
          path: options.baseDir ? join(options.baseDir, file) : file,
          type: result.type,
        });
      }
    }
    return out;
  };

  return {
    async devServer(url) {
      // Keep the root entrypoint independent from the optional Node-only WS bundle.
      const moduleName = "@ngxdocs/local-content/dev/ws";
      const dev = (await import(moduleName)) as {
        watchWithDevServer(
          source: WatchableSource,
          options?: { url?: string }
        ): Promise<() => void>;
      };
      await dev.watchWithDevServer(this, { url });
    },
    dir,
    dynamicSource(options = {}) {
      return {
        configure(loader) {
          registeredLoaders.add(loader);
        },
        files: () => createFiles(options),
        subscribe(listener) {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
      };
    },
    include,
    invalidateAll() {
      parsedCache.clear();
      invalidate();
    },
    invalidateFile(file) {
      const absolutePath = isAbsolute(file)
        ? resolve(file)
        : resolve(dir, file);
      parsedCache.delete(absolutePath);
      invalidate();
    },
    staticSource(options = {}) {
      const cacheKey = normalize(options.baseDir ?? ".");
      let result = staticCache.get(cacheKey);
      if (!result) {
        result = createFiles(options).then((files) => ({ files }));
        staticCache.set(cacheKey, result);
      }
      return result;
    },
  };
}

export function watchLocalSource(
  source: LocalSource<unknown, unknown>,
  options: WatchLocalSourceOptions = {}
): FSWatcher {
  const watcher = watch([...source.include], {
    cwd: source.dir,
    ignoreInitial: true,
  });
  const handle = (type: LocalSourceEvent["type"], file: string) => {
    const absolutePath = resolve(source.dir, file);
    source.invalidateFile(absolutePath);
    options.onEvent?.({ file: absolutePath, type });
  };
  watcher.on("add", (file) => handle("add", file));
  watcher.on("change", (file) => handle("change", file));
  watcher.on("unlink", (file) => handle("unlink", file));
  return watcher;
}

export interface LocalContentViteOptions {
  source: LocalSource<unknown, unknown>;
  eventName?: string;
}

export function localContentVitePlugin(
  options: LocalContentViteOptions
): Plugin {
  const eventName = options.eventName ?? "ngxdocs:content-update";
  let server: ViteDevServer | undefined;
  return {
    async buildStart() {
      await options.source.staticSource();
    },
    configureServer(value) {
      server = value;
      value.watcher.add(options.source.dir);
    },
    handleHotUpdate(context) {
      if (!isWithin(options.source.dir, context.file)) {
        return;
      }
      options.source.invalidateFile(context.file);
      server?.ws.send({
        data: {
          file: relative(options.source.dir, context.file).replaceAll(
            "\\",
            "/"
          ),
        },
        event: eventName,
        type: "custom",
      });
    },
    name: "ngxdocs:local-content",
  };
}

export type LocalContentProtocolMessage =
  | { type: "connected"; revision: number }
  | { type: "update"; revision: number; event: LocalSourceEvent }
  | { type: "error"; message: string };

export interface LocalContentDevServerOptions {
  port?: number;
  host?: string;
  path?: string;
}

export interface LocalContentDevServer {
  readonly url: string;
  readonly port: number;
  broadcast(message: LocalContentProtocolMessage): void;
  close(): Promise<void>;
}

export async function createLocalContentDevServer(
  source: LocalSource<unknown, unknown>,
  options: LocalContentDevServerOptions = {}
): Promise<LocalContentDevServer> {
  const host = options.host ?? "localhost";
  const websocketPath = options.path ?? "/_ngxdocs/content";
  const sockets = new Set<Duplex>();
  let revision = 0;
  const server = createServer(async (request, response) => {
    if (request.url === "/_ngxdocs/health") {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ ok: true, revision }));
      return;
    }
    response.statusCode = 404;
    response.end("Not found");
  });
  server.on("upgrade", (request, socket) => {
    if (request.url !== websocketPath) {
      socket.destroy();
      return;
    }
    const key = request.headers["sec-websocket-key"];
    if (typeof key !== "string") {
      socket.destroy();
      return;
    }
    const accept = createHash("sha1")
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`
    );
    sockets.add(socket);
    socket.once("close", () => sockets.delete(socket));
    socket.once("error", () => sockets.delete(socket));
    socket.write(websocketTextFrame({ revision, type: "connected" }));
  });
  const watcher = watchLocalSource(source, {
    onEvent(event) {
      revision += 1;
      const frame = websocketTextFrame({ event, revision, type: "update" });
      for (const socket of sockets) {
        socket.write(frame);
      }
    },
  });
  await listen(server, options.port ?? 0, host);
  const address = server.address();
  const port =
    typeof address === "object" && address ? address.port : (options.port ?? 0);
  return {
    broadcast(message) {
      const frame = websocketTextFrame(message);
      for (const socket of sockets) {
        socket.write(frame);
      }
    },
    async close() {
      await watcher.close();
      for (const socket of sockets) {
        socket.destroy();
      }
      await closeServer(server);
    },
    port,
    url: `ws://${host}:${port}${websocketPath}`,
  };
}

export interface ConnectLocalContentOptions {
  url: string;
  reconnectMs?: number;
  WebSocket?: typeof globalThis.WebSocket;
  onMessage(message: LocalContentProtocolMessage): void;
  onStatusChange?: (status: "connecting" | "open" | "closed") => void;
}

export function connectLocalContent(options: ConnectLocalContentOptions): {
  close(): void;
} {
  const WebSocketConstructor = options.WebSocket ?? globalThis.WebSocket;
  if (!WebSocketConstructor) {
    throw new Error("WebSocket is not available in this runtime");
  }
  let closed = false;
  let socket: WebSocket | undefined;
  let reconnect: ReturnType<typeof setTimeout> | undefined;
  const connect = (): void => {
    if (closed) {
      return;
    }
    options.onStatusChange?.("connecting");
    socket = new WebSocketConstructor(options.url);
    socket.addEventListener("open", () => options.onStatusChange?.("open"));
    socket.addEventListener("message", (event) => {
      try {
        options.onMessage(
          JSON.parse(String(event.data)) as LocalContentProtocolMessage
        );
      } catch {
        options.onMessage({
          message: "Invalid local-content protocol message",
          type: "error",
        });
      }
    });
    socket.addEventListener("close", () => {
      options.onStatusChange?.("closed");
      if (!closed) {
        reconnect = setTimeout(connect, options.reconnectMs ?? 750);
      }
    });
  };
  connect();
  return {
    close() {
      closed = true;
      clearTimeout(reconnect);
      socket?.close();
    },
  };
}

export function bindAnalogContentReload(
  url: string,
  reload: (event: LocalSourceEvent) => void = () =>
    globalThis.location?.reload()
): { close(): void } {
  return connectLocalContent({
    onMessage(message) {
      if (message.type === "update") {
        reload(message.event);
      }
    },
    url,
  });
}

function websocketTextFrame(message: LocalContentProtocolMessage): Buffer {
  const payload = Buffer.from(JSON.stringify(message));
  if (payload.length < 126) {
    return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  }
  if (payload.length <= 0xff_ff) {
    const header = Buffer.allocUnsafe(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(payload.length, 2);
    return Buffer.concat([header, payload]);
  }
  const header = Buffer.allocUnsafe(10);
  header[0] = 0x81;
  header[1] = 127;
  header.writeBigUInt64BE(BigInt(payload.length), 2);
  return Buffer.concat([header, payload]);
}

function listen(server: Server, port: number, host: string): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolvePromise);
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    server.close((error) => (error ? reject(error) : resolvePromise()));
  });
}

function isWithin(parent: string, file: string): boolean {
  const value = relative(parent, file);
  return value !== ".." && !value.startsWith(`..${sep}`) && !isAbsolute(value);
}

function defaultErrorHandler(error: unknown, file: string): void {
  console.error(`[ngxdocs] Failed to parse ${file}`, error);
}
