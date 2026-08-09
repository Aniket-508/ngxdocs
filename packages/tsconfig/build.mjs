import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const source = resolve(import.meta.dirname);
const destination = resolve(
  import.meta.dirname,
  "../../dist/packages/tsconfig"
);
const files = ["base.json", "analog.json", "angular-library.json", "node.json"];

await rm(destination, { force: true, recursive: true });
await mkdir(destination, { recursive: true });
await Promise.all(
  files.map((file) => cp(resolve(source, file), resolve(destination, file)))
);

const manifest = JSON.parse(
  await readFile(resolve(source, "package.json"), "utf8")
);
await writeFile(
  resolve(destination, "package.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);
