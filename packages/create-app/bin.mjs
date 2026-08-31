#!/usr/bin/env node
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

import { createNgxdocsApp } from "./fesm2022/create-ngxdocs-app.mjs";

const args = process.argv.slice(2);
let name = args.find((value) => !value.startsWith("-"));
const terminal = createInterface({ input: stdin, output: stdout });
name ||= await terminal.question("Project name: ");
const template = args.includes("--api")
  ? "api"
  : (args.includes("--blog")
    ? "blog"
    : "docs");
const packageManager = args.includes("--npm")
  ? "npm"
  : args.includes("--yarn")
    ? "yarn"
    : args.includes("--bun")
      ? "bun"
      : "pnpm";
terminal.close();
const plan = await createNgxdocsApp({
  git: !args.includes("--no-git"),
  install: !args.includes("--no-install"),
  name,
  packageManager,
  template,
});
stdout.write(`Created ${plan.directory}\nRun: ${plan.devCommand}\n`);
