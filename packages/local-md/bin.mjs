#!/usr/bin/env node
import { startLocalMarkdownDevServer } from "./fesm2022/ngxdocs-local-md.mjs";

const args = process.argv.slice(2);
const value = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index !== -1 ? args[index + 1] : fallback;
};
const running = await startLocalMarkdownDevServer({
  dir: value("--dir", "src/content"),
  host: value("--host", "localhost"),
  port: Number(value("--port", "0")),
});
process.stdout.write(`ngxdocs local-md: ${running.server.url}\n`);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await running.close();
    process.exit(0);
  });
}
