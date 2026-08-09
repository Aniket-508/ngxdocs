#!/usr/bin/env node

import { startNgxdocsMcpServer } from "../fesm2022/ngxdocs-mcp-server.mjs";

const args = process.argv.slice(2);
const urlIndex = args.indexOf("--url");
const manifestIndex = args.indexOf("--manifest");
const baseUrl =
  (urlIndex !== -1 ? args[urlIndex + 1] : undefined) ??
  process.env.NGXDOCS_MCP_SERVER_URL;
const manifestPath =
  (manifestIndex !== -1 ? args[manifestIndex + 1] : undefined) ??
  process.env.NGXDOCS_MCP_MANIFEST_PATH;

if (!baseUrl) {
  console.error(
    "Usage: ngxdocs-mcp --url https://docs.example.com [--manifest /agent-readability.json]"
  );
  process.exit(1);
}

await startNgxdocsMcpServer({ baseUrl, manifestPath });
