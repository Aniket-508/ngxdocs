#!/usr/bin/env node
import { startPreview } from "./fesm2022/ngxdocs-preview.mjs";

const args = process.argv.slice(2);
const value = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : fallback;
};
const preview = await startPreview({
  contentDir: value("--content", "src/content"),
  port: Number(value("--port", "4174")),
  host: value("--host", "localhost"),
});
process.stdout.write(`ngxdocs preview: ${preview.plan.url}\n`);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await preview.close();
    process.exit(0);
  });
