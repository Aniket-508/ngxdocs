#!/usr/bin/env node

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dirname = fileURLToPath(new URL(".", import.meta.url));
const publicDir = resolve(dirname, "../../../dist/apps/docs/analog/public");
const port = Number(process.argv[2] ?? process.env.PORT ?? 4400);
const host = "127.0.0.1";

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".md", "text/markdown; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"],
]);

function pathInsidePublicDir(pathname) {
  const decoded = decodeURIComponent(pathname).replace(/^\/+/, "");
  const candidate = resolve(publicDir, decoded);
  return candidate === publicDir || candidate.startsWith(`${publicDir}${sep}`)
    ? candidate
    : undefined;
}

async function resolveFile(pathname) {
  const candidate = pathInsidePublicDir(pathname);
  if (!candidate) return undefined;

  try {
    const info = await stat(candidate);
    if (info.isFile()) return candidate;
    if (info.isDirectory()) {
      const index = resolve(candidate, "index.html");
      if ((await stat(index)).isFile()) return index;
    }
  } catch {
    // Extensionless documentation URLs map to their prerendered index file.
    try {
      const index = resolve(candidate, "index.html");
      if ((await stat(index)).isFile()) return index;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  try {
    const url = new URL(request.url ?? "/", `http://${host}:${port}`);
    const file = await resolveFile(url.pathname);
    if (!file) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "Content-Type": contentTypes.get(extname(file)) ?? "application/octet-stream",
    });
    if (request.method === "HEAD") response.end();
    else createReadStream(file).pipe(response);
  } catch (error) {
    response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(error instanceof Error ? error.message : "Bad request");
  }
});

server.listen(port, host, () => {
  console.log(`serving ${publicDir} at http://${host}:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
