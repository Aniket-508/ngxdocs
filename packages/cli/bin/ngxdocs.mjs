#!/usr/bin/env node

import {
  applyScaffold,
  auditDocs,
  componentRegistry,
  createComponentPlan,
  createInitPlan,
  createRegistryPlan,
  diffScaffold,
  doctor,
  evaluateDocs,
  fetchComponentRegistry,
  formatAuditResult,
  formatEvalReport,
  updateComponents,
} from "../fesm2022/ngxdocs-cli.mjs";

const [command = "help", ...args] = process.argv.slice(2);
const overwrite = args.includes("--overwrite");

if (command === "init") {
  const brandIndex = args.indexOf("--brand");
  const brand = brandIndex !== -1 ? args[brandIndex + 1] : undefined;
  const written = await applyScaffold(createInitPlan({ brand }), { overwrite });
  console.log(`Created ${written.length} Ngxdocs files.`);
} else if (command === "add") {
  const names = args.filter((arg) => !arg.startsWith("--"));
  const selected = names[0] === "all" ? componentRegistry : names;
  const written = await applyScaffold(createComponentPlan(selected), {
    overwrite,
  });
  console.log(`Installed ${written.length} component wrappers.`);
} else if (command === "doctor") {
  const result = await doctor();
  for (const check of result.checks) {
    console.log(`${check.ok ? "✓" : "✗"} ${check.name}: ${check.message}`);
  }
  if (!result.ok) {
    process.exitCode = 1;
  }
} else if (command === "audit") {
  const contentIndex = args.indexOf("--content-dir");
  const result = await auditDocs({
    contentDir: contentIndex !== -1 ? args[contentIndex + 1] : undefined,
  });
  console.log(formatAuditResult(result));
  if (!result.valid) {
    process.exitCode = 1;
  }
} else if (command === "eval") {
  const contentIndex = args.indexOf("--content-dir");
  const endpointIndex = args.indexOf("--endpoint");
  const modelIndex = args.indexOf("--model");
  const formatIndex = args.indexOf("--format");
  const format = formatIndex !== -1 ? args[formatIndex + 1] : "markdown";
  const report = await evaluateDocs({
    apiKey: process.env.NGXDOCS_AI_API_KEY,
    contentDir: contentIndex !== -1 ? args[contentIndex + 1] : undefined,
    endpoint:
      (endpointIndex !== -1 ? args[endpointIndex + 1] : undefined) ??
      process.env.NGXDOCS_AI_ENDPOINT,
    model:
      (modelIndex !== -1 ? args[modelIndex + 1] : undefined) ??
      process.env.NGXDOCS_AI_MODEL,
  });
  console.log(
    formatEvalReport(report, format === "json" ? "json" : "markdown")
  );
  if (report.failed > 0) {
    process.exitCode = 1;
  }
} else if (command === "update" || command === "diff") {
  const registryIndex = args.indexOf("--registry");
  const registry =
    registryIndex !== -1
      ? await fetchComponentRegistry(args[registryIndex + 1])
      : undefined;
  const names = args.filter(
    (arg, index) => !arg.startsWith("--") && index !== registryIndex + 1
  );
  const selected =
    names[0] === "all" || names.length === 0 ? componentRegistry : names;
  if (command === "update") {
    const result = await updateComponents(selected, registry);
    console.log(`Updated ${result.written.length} component wrappers.`);
  } else {
    const result = await diffScaffold(createRegistryPlan(selected, registry));
    for (const file of result) {
      console.log(`${file.status.toUpperCase()} ${file.path}`);
      for (const line of file.patch) {
        console.log(`  ${line}`);
      }
    }
  }
} else {
  console.log(
    `ngxdocs CLI\n\n  ngxdocs init [--brand NAME] [--overwrite]\n  ngxdocs add <component|all> [--overwrite]\n  ngxdocs update [component|all] [--registry URL]\n  ngxdocs diff [component|all] [--registry URL]\n  ngxdocs doctor\n  ngxdocs audit [--content-dir PATH]\n  ngxdocs eval [--content-dir PATH] [--endpoint URL] [--model MODEL] [--format markdown|json]`
  );
}
