import { resolve } from "node:path";

import type { WatchableSource } from "@ngxdocs/local-content";
import { WebSocket } from "ws";
import type { RawData } from "ws";

// These values intentionally match Fumadocs' published local-md wire contract.
export const DEV_SERVER_PATH = "/_fumadocs_local_md";
export const DEV_SERVER_ENV_NAMES = [
  "FD_LOCAL_MD_DEV_SERVER_URL",
  "NEXT_PUBLIC_FD_LOCAL_MD_DEV_SERVER_URL",
  "VITE_FD_LOCAL_MD_DEV_SERVER_URL",
] as const;

export type DevWatchEvent =
  | "add"
  | "addDir"
  | "change"
  | "unlink"
  | "unlinkDir";

export interface WatchDirOptions {
  dir: string;
  includes: string[];
}

export interface DevClientEvent extends WatchDirOptions {
  type: "watch-dir";
}

export type DevServerEvent =
  | {
      type: "change";
      event: DevWatchEvent;
      absolutePath: string;
      timestamp: number;
    }
  | { type: "error"; message: string; timestamp: number };

export function encodeDevClientEvent(event: DevClientEvent): string {
  return JSON.stringify(event);
}

export function decodeDevClientEvent(
  value: string
): DevClientEvent | undefined {
  try {
    return JSON.parse(value) as DevClientEvent;
  } catch {
    return undefined;
  }
}

export function encodeDevEvent(event: DevServerEvent): string {
  return JSON.stringify(event);
}

export function decodeDevEvent(value: string): DevServerEvent | undefined {
  try {
    return JSON.parse(value) as DevServerEvent;
  } catch {
    return undefined;
  }
}

export function getDevServerUrlFromEnv(): string | undefined {
  if (typeof process === "object" && "env" in process) {
    return (
      process.env["FD_LOCAL_MD_DEV_SERVER_URL"] ??
      process.env["NEXT_PUBLIC_FD_LOCAL_MD_DEV_SERVER_URL"] ??
      process.env["VITE_FD_LOCAL_MD_DEV_SERVER_URL"]
    );
  }
  const { env } = import.meta as ImportMeta & {
    env?: Record<string, string | undefined>;
  };
  return (
    env?.[DEV_SERVER_ENV_NAMES[0]] ??
    env?.[DEV_SERVER_ENV_NAMES[1]] ??
    env?.[DEV_SERVER_ENV_NAMES[2]]
  );
}

export function setDevServerUrlInEnv(url: string): void {
  for (const name of DEV_SERVER_ENV_NAMES) {
    process.env[name] = url;
  }
}

const connectionStore = new Map<string, DevServerConnection>();

export function connectDevServer(url: string): DevServerConnection {
  let connection = connectionStore.get(url);
  if (!connection) {
    connection = new DevServerConnection(url);
    connectionStore.set(url, connection);
  }
  return connection;
}

export class DevServerConnection {
  private readonly listeners = new Set<(event: DevServerEvent) => void>();
  private pendingEvents: DevClientEvent[] = [];
  private socket?: WebSocket;
  readonly url: string;

  constructor(url: string) {
    this.url = url;
    this.connect();
  }

  subscribe(listener: (event: DevServerEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  send(message: DevClientEvent): void {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      this.pendingEvents.push(message);
      return;
    }
    this.socket.send(encodeDevClientEvent(message));
  }

  close(): void {
    this.socket?.close();
    this.listeners.clear();
    connectionStore.delete(this.url);
  }

  private connect(): void {
    if (this.socket) {
      return;
    }
    const socket = new WebSocket(this.url);
    this.socket = socket;
    socket.on("open", () => {
      console.log(
        `[@ngxdocs/local-content] connected to dev server at ${this.url}`
      );
      for (const event of this.pendingEvents) {
        this.send(event);
      }
      this.pendingEvents = [];
    });
    socket.on("message", (data) => {
      const event = decodeDevEvent(rawDataToString(data));
      if (event) {
        for (const listener of this.listeners) {
          listener(event);
        }
      }
    });
    socket.on("close", () => {
      this.socket = undefined;
      console.log(
        `[@ngxdocs/local-content] disconnected from dev server at ${this.url}`
      );
    });
    socket.on("error", (error) => console.error(error));
  }
}

export interface ConnectOptions {
  /** Defaults to the URL published by the standalone dev server. */
  url?: string;
  warnWhenMissing?: boolean;
}

/** Watch a source through the standalone multi-process development server. */
export async function watchWithDevServer(
  source: WatchableSource,
  {
    url = getDevServerUrlFromEnv(),
    warnWhenMissing = true,
  }: ConnectOptions = {}
): Promise<() => void> {
  if (!url) {
    if (warnWhenMissing) {
      console.warn(
        "[@ngxdocs/local-content] dev server URL was not found; pass `url` explicitly"
      );
    }
    return () => {};
  }
  const connection = connectDevServer(url);
  connection.send({
    dir: resolve(source.dir),
    includes: [...source.include],
    type: "watch-dir",
  });
  return connection.subscribe((event) => {
    if (event.type === "change") {
      source.invalidateFile(event.absolutePath);
    }
  });
}

function rawDataToString(data: RawData): string {
  if (typeof data === "string") {
    return data;
  }
  if (data instanceof ArrayBuffer) {
    return Buffer.from(data).toString("utf8");
  }
  if (Array.isArray(data)) {
    return Buffer.concat(data).toString("utf8");
  }
  return data.toString("utf8");
}
