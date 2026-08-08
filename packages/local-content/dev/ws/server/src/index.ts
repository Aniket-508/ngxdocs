import { spawn } from "node:child_process";
import { resolve, relative } from "node:path";
import { parseArgs } from "node:util";
import { watch, type ChokidarOptions, type FSWatcher } from "chokidar";
import picomatch, { type Matcher } from "picomatch";
import {
  decodeDevClientEvent,
  DEV_SERVER_PATH,
  encodeDevEvent,
  setDevServerUrlInEnv,
  type DevServerEvent,
  type DevWatchEvent,
  type WatchDirOptions,
} from "@ngxdocs/local-content/dev/ws";
import { WebSocket, WebSocketServer, type RawData } from "ws";

const WATCH_EVENTS = new Set<DevWatchEvent>(["add", "addDir", "change", "unlink", "unlinkDir"]);

export interface DevServerOptions {
  port: number;
  host?: string;
  /** Customize the watcher after ngxdocs applies its safe defaults. */
  watchOptions?: (options: ChokidarOptions) => ChokidarOptions;
}

export interface DevServerHandle {
  url: string;
  port: number;
  host: string;
  watcher: FSWatcher;
  close(): Promise<void>;
}

/** Start the standalone watcher used when a framework runs multiple workers. */
export async function startDevServer(options: DevServerOptions): Promise<DevServerHandle> {
  const host = options.host ?? "127.0.0.1";
  const clients = new Set<Client>();
  let watchOptions: ChokidarOptions = {
    ignoreInitial: true,
    followSymlinks: false,
    ignored(file, stats) {
      if (!stats?.isFile()) return false;
      for (const client of clients) {
        for (const [dir, entry] of client.watching) {
          if (entry.matcher(relative(dir, file))) return false;
        }
      }
      return true;
    },
  };
  watchOptions = options.watchOptions?.(watchOptions) ?? watchOptions;

  const watcher = watch([], watchOptions);
  const server = new WebSocketServer({ path: DEV_SERVER_PATH, port: options.port, host });

  const broadcast = (event: DevServerEvent): void => {
    const encoded = encodeDevEvent(event);
    for (const client of clients) {
      if (client.socket.readyState !== WebSocket.OPEN) {
        clients.delete(client);
        continue;
      }
      client.socket.send(encoded);
    }
  };

  server.on("connection", (socket) => {
    const client = new Client(socket);
    clients.add(client);
    socket.on("message", (data) => {
      const event = decodeDevClientEvent(rawDataToString(data));
      if (!event || event.type !== "watch-dir") return;
      const dir = resolve(event.dir);
      if (client.watching.has(dir)) return;
      client.addWatching(dir, event);
      watcher.add(dir);
    });
    socket.on("close", () => {
      clients.delete(client);
      for (const dir of client.watching.keys()) removeWatchDir(dir);
    });
  });

  watcher.on("all", (event, filePath) => {
    if (!WATCH_EVENTS.has(event as DevWatchEvent)) return;
    broadcast({
      type: "change",
      event: event as DevWatchEvent,
      absolutePath: filePath,
      timestamp: Date.now(),
    });
  });
  watcher.on("error", (error) => {
    broadcast({
      type: "error",
      message: error instanceof Error ? error.message : String(error),
      timestamp: Date.now(),
    });
  });

  await new Promise<void>((resolvePromise, reject) => {
    server.once("error", reject);
    server.once("listening", () => {
      server.off("error", reject);
      resolvePromise();
    });
  });
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : options.port;
  const url = `ws://${host}:${port}${DEV_SERVER_PATH}`;
  console.log(`[@ngxdocs/local-content] dev server is ready at ${url}`);

  return {
    url,
    port,
    host,
    watcher,
    async close() {
      for (const client of clients) client.close();
      clients.clear();
      await watcher.close();
      await new Promise<void>((resolvePromise, reject) => {
        server.close((error) => (error ? reject(error) : resolvePromise()));
      });
    },
  };

  function removeWatchDir(dir: string): void {
    for (const client of clients) {
      if (client.watching.has(dir)) return;
    }
    void watcher.unwatch(dir);
  }
}

class Client {
  readonly watching = new Map<string, { matcher: Matcher }>();

  constructor(readonly socket: WebSocket) {}

  addWatching(dir: string, options: WatchDirOptions): void {
    this.watching.set(dir, { matcher: picomatch(options.includes) });
  }

  close(): void {
    this.socket.close();
  }
}

function rawDataToString(data: RawData): string {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString("utf8");
  if (Array.isArray(data)) return Buffer.concat(data).toString("utf8");
  return data.toString("utf8");
}

export interface DevServerCliOptions {
  name: string;
  version: string;
  defaultPort?: number;
}

/** Run `<name> dev -- <command>` with the watcher URL published in its environment. */
export async function runDevServerCli({
  name,
  version,
  defaultPort = 8000,
}: DevServerCliOptions): Promise<never> {
  const argv = process.argv.slice(2);
  const separator = argv.indexOf("--");
  const own = separator === -1 ? argv : argv.slice(0, separator);
  const command = separator === -1 ? [] : argv.slice(separator + 1);
  let values: { port?: string; help?: boolean; version?: boolean };
  let positionals: string[];

  try {
    ({ values, positionals } = parseArgs({
      args: own,
      options: {
        port: { type: "string", short: "p" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "V" },
      },
      allowPositionals: true,
    }));
  } catch (error) {
    console.error((error as Error).message);
    return exit(1);
  }

  if (values.version) {
    console.log(version);
    return exit(0);
  }
  if (values.help || positionals[0] !== "dev" || command.length === 0) {
    console.log(usage(name, defaultPort));
    return exit(values.help ? 0 : 1);
  }
  const port = values.port === undefined ? defaultPort : Number(values.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(`invalid port: ${values.port}`);
    return exit(1);
  }

  const handle = await startDevServer({ port });
  setDevServerUrlInEnv(handle.url);
  const child = spawn(command[0], command.slice(1), { stdio: "inherit", env: process.env });
  const forwardSignal = (signal: NodeJS.Signals): void => {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal);
  };
  process.on("SIGINT", forwardSignal);
  process.on("SIGTERM", forwardSignal);
  let exitCode = 1;
  try {
    exitCode = await new Promise<number>((resolvePromise, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) => {
        resolvePromise(signal ? signalToExitCode(signal) : (code ?? 0));
      });
    });
  } finally {
    process.off("SIGINT", forwardSignal);
    process.off("SIGTERM", forwardSignal);
    await handle.close().catch(() => undefined);
  }
  return exit(exitCode);
}

function usage(name: string, defaultPort: number): string {
  return [
    `Usage: ${name} dev [options] -- <command...>`,
    "",
    "Starts the content dev server, then runs <command> with its URL in the environment.",
    "",
    "Options:",
    `  -p, --port <number>  port for the dev server (default: ${defaultPort})`,
    "  -V, --version        print the version number",
    "  -h, --help           show this message",
    "",
    `Example: ${name} dev -- nx serve docs`,
  ].join("\n");
}

function exit(code: number): never {
  process.exit(code);
}

function signalToExitCode(signal: NodeJS.Signals): number {
  if (signal === "SIGINT") return 130;
  if (signal === "SIGTERM") return 143;
  return 1;
}
