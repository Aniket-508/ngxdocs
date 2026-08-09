import type { OnDestroy, OnInit } from "@angular/core";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export type DevServerEvent =
  | {
      type: "change";
      event: "add" | "addDir" | "change" | "unlink" | "unlinkDir";
      absolutePath: string;
      timestamp: number;
    }
  | { type: "error"; message: string; timestamp: number };

function decodeDevEvent(value: string): DevServerEvent | undefined {
  try {
    return JSON.parse(value) as DevServerEvent;
  } catch {
    return undefined;
  }
}

function getDevServerUrlFromEnv(): string | undefined {
  const { env } = import.meta as ImportMeta & {
    env?: Record<string, string | undefined>;
  };
  return (
    env?.["FD_LOCAL_MD_DEV_SERVER_URL"] ??
    env?.["NEXT_PUBLIC_FD_LOCAL_MD_DEV_SERVER_URL"] ??
    env?.["VITE_FD_LOCAL_MD_DEV_SERVER_URL"]
  );
}

/** Angular counterpart of Fumadocs' client-only development refresh bridge. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-local-content-dev-client",
  standalone: true,
  template: "",
})
export class DevClient implements OnInit, OnDestroy {
  readonly url = input<string>();
  readonly onUpdate = input<(event: DevServerEvent) => void>();
  private socket?: WebSocket;

  ngOnInit(): void {
    const url = this.url() ?? getDevServerUrlFromEnv();
    if (!url || typeof WebSocket === "undefined") {
      return;
    }
    const socket = new WebSocket(url);
    this.socket = socket;
    socket.onopen = () => {
      console.log(`[@ngxdocs/local-content] connected to dev server at ${url}`);
    };
    socket.onmessage = (message) => {
      const event = decodeDevEvent(String(message.data));
      if (!event) {
        return;
      }
      if (this.onUpdate()) {
        this.onUpdate()?.(event);
      } else if (event.type === "change") {
        globalThis.location?.reload();
      }
    };
    socket.onclose = () => {
      console.log(
        `[@ngxdocs/local-content] disconnected from dev server at ${url}`
      );
    };
  }

  ngOnDestroy(): void {
    this.socket?.close();
  }
}
