import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { relative, resolve } from "node:path";

import { watch } from "chokidar";
import frontMatter from "front-matter";
import { marked } from "marked";
import { glob } from "tinyglobby";

export interface NgxdocsPreviewConfig {
  root?: string;
  contentDir?: string;
  include?: readonly string[];
  ignore?: readonly string[];
  port?: number;
  host?: string;
  title?: string;
  basePath?: string;
  open?: boolean;
}

export interface PreviewPlan {
  root: string;
  contentDir: string;
  include: readonly string[];
  ignore: readonly string[];
  port: number;
  host: string;
  title: string;
  basePath: string;
  url: string;
}

export interface PreviewPage {
  path: string;
  slug: string;
  title: string;
  description: string;
  markdown: string;
  html: string;
  updatedAt: number;
}

export interface PreviewSnapshot {
  revision: number;
  pages: readonly PreviewPage[];
}

export interface PreviewStore {
  snapshot(): PreviewSnapshot;
  replace(pages: readonly PreviewPage[]): PreviewSnapshot;
  subscribe(listener: (snapshot: PreviewSnapshot) => void): () => void;
}

export interface RunningPreview {
  readonly plan: PreviewPlan;
  readonly store: PreviewStore;
  close(): Promise<void>;
}

export function definePreviewConfig(
  config: NgxdocsPreviewConfig
): NgxdocsPreviewConfig {
  return Object.freeze({ ...config });
}

export function createPreviewPlan(
  config: NgxdocsPreviewConfig = {}
): PreviewPlan {
  const root = resolve(config.root ?? process.cwd());
  const contentDir = resolve(root, config.contentDir ?? "src/content");
  const port = config.port ?? 4174;
  const host = config.host ?? "localhost";
  const basePath = `/${(config.basePath ?? "docs").replaceAll(/^\/+|\/+$/g, "")}`;
  return {
    basePath,
    contentDir,
    host,
    ignore: config.ignore ?? ["**/node_modules/**", "**/.git/**"],
    include: config.include ?? ["**/*.md", "**/*.mdx"],
    port,
    root,
    title: config.title ?? "ngxdocs preview",
    url: `http://${host}:${port}`,
  };
}

export function createPreviewStore(
  initial: readonly PreviewPage[] = []
): PreviewStore {
  let current: PreviewSnapshot = { pages: [...initial], revision: 0 };
  const listeners = new Set<(snapshot: PreviewSnapshot) => void>();
  return {
    replace(pages) {
      current = { pages: [...pages], revision: current.revision + 1 };
      for (const listener of listeners) {
        listener(current);
      }
      return current;
    },
    snapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export async function loadPreviewPages(
  plan: PreviewPlan
): Promise<PreviewPage[]> {
  const paths = await glob(plan.include, {
    absolute: true,
    cwd: plan.contentDir,
    ignore: plan.ignore,
  });
  return Promise.all(
    paths.sort().map(async (path) => {
      const source = await readFile(path, "utf8");
      const parsed = frontMatter<{ title?: string; description?: string }>(
        source
      );
      const relativePath = relative(plan.contentDir, path).replaceAll(
        "\\",
        "/"
      );
      const slug = relativePath
        .replace(/\.(?:md|mdx)$/i, "")
        .replace(/(^|\/)index$/i, "$1")
        .replace(/\/$/, "");
      return {
        description: parsed.attributes.description ?? "",
        html: await marked.parse(parsed.body),
        markdown: parsed.body,
        path,
        slug,
        title: parsed.attributes.title ?? humanize(slug || "index"),
        updatedAt: Date.now(),
      };
    })
  );
}

export async function startPreview(
  config: NgxdocsPreviewConfig = {}
): Promise<RunningPreview> {
  const plan = createPreviewPlan(config);
  const store = createPreviewStore(await loadPreviewPages(plan));
  const clients = new Set<import("node:http").ServerResponse>();
  const server = createServer((request, response) => {
    if (request.url === "/_ngxdocs/events") {
      response.writeHead(200, {
        "cache-control": "no-cache",
        connection: "keep-alive",
        "content-type": "text/event-stream",
      });
      response.write(`event: ready\ndata: ${store.snapshot().revision}\n\n`);
      clients.add(response);
      request.once("close", () => clients.delete(response));
      return;
    }
    const path = decodeURIComponent((request.url ?? "/").split("?")[0]);
    const slug = path
      .replace(new RegExp(`^${escapeRegExp(plan.basePath)}/?`), "")
      .replaceAll(/^\/+|\/+$/g, "");
    const snapshot = store.snapshot();
    const page =
      snapshot.pages.find((candidate) => candidate.slug === slug) ??
      (slug ? undefined : snapshot.pages[0]);
    response.setHeader("content-type", "text/html; charset=utf-8");
    if (!page) {
      response.statusCode = 404;
      response.end(renderIndex(plan, snapshot));
      return;
    }
    response.end(renderPage(plan, page));
  });
  const watcher = watch([...plan.include], {
    cwd: plan.contentDir,
    ignoreInitial: true,
    ignored: [...plan.ignore],
  });
  const refresh = debounce(async () => {
    const snapshot = store.replace(await loadPreviewPages(plan));
    for (const client of clients) {
      client.write(`event: update\ndata: ${snapshot.revision}\n\n`);
    }
  }, 40);
  watcher.on("add", refresh).on("change", refresh).on("unlink", refresh);
  await listen(server, plan.port, plan.host);
  return {
    close: async () => {
      await Promise.all([closeServer(server), watcher.close()]);
    },
    plan,
    store,
  };
}

export function previewVitePlugin(config: NgxdocsPreviewConfig = {}): {
  name: string;
  handleHotUpdate(context: {
    file: string;
    server: { ws: { send(message: unknown): void } };
  }): void;
} {
  const plan = createPreviewPlan(config);
  return {
    handleHotUpdate(context) {
      if (context.file.startsWith(plan.contentDir)) {
        context.server.ws.send({
          data: { file: context.file },
          event: "ngxdocs:content-update",
          type: "custom",
        });
      }
    },
    name: "ngxdocs:preview",
  };
}

function renderIndex(plan: PreviewPlan, snapshot: PreviewSnapshot): string {
  const links = snapshot.pages
    .map(
      (page) =>
        `<li><a href="${plan.basePath}/${encodeURI(page.slug)}">${escapeHtml(page.title)}</a></li>`
    )
    .join("");
  return shell(plan, `<h1>${escapeHtml(plan.title)}</h1><ul>${links}</ul>`);
}

function renderPage(plan: PreviewPlan, page: PreviewPage): string {
  return shell(
    plan,
    `<nav><a href="/">All pages</a></nav><article><h1>${escapeHtml(page.title)}</h1>${page.html}</article>`
  );
}

function shell(plan: PreviewPlan, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(plan.title)}</title><style>body{font:16px/1.6 system-ui;max-width:50rem;margin:auto;padding:2rem}pre{overflow:auto;padding:1rem;background:#111;color:#eee}</style></head><body>${body}<script>new EventSource('/_ngxdocs/events').addEventListener('update',()=>location.reload())</script></body></html>`;
}

function humanize(slug: string): string {
  return (slug.split("/").pop() ?? slug)
    .replaceAll(/[-_]/g, " ")
    .replaceAll(/\b\w/g, (letter) => letter.toUpperCase());
}

function escapeHtml(value: string): string {
  return value
    .replaceAll(/&/g, "&amp;")
    .replaceAll(/</g, "&lt;")
    .replaceAll(/>/g, "&gt;")
    .replaceAll(/"/g, "&quot;");
}

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

function debounce(task: () => Promise<void>, delay: number): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(() => void task(), delay);
  };
}

function listen(server: Server, port: number, host: string): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => resolvePromise());
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolvePromise, reject) =>
    server.close((error) => (error ? reject(error) : resolvePromise()))
  );
}
