#!/usr/bin/env node

import { tegami } from "tegami";
import type { PublishPlan } from "tegami";
import { runCli } from "tegami/cli";
import { github } from "tegami/plugins/github";

export const paper = tegami({
  groups: {
    cli: {
      syncBump: true,
      syncGitTag: true,
    },
    ngxdocs: {
      syncBump: true,
      syncGitTag: true,
    },
  },
  ignore: ["ngxdocs", "docs"],
  npm: {
    bumpDep: ({ dependent, kind }) => {
      if (dependent.manifest.private === true || kind === "devDependencies") {
        return false;
      }

      return kind === "peerDependencies" ? "major" : "patch";
    },
    client: "pnpm",
    trustedPublish: {
      provider: "github",
      workflow: "publish.yml",
    },
    updateLockFile: true,
  },
  packages: {
    "@ngxdocs/cli": { group: "cli" },
    "create-ngxdocs-app": { group: "cli" },
    "create-ngxdocs-versions": { group: "cli" },
    "ngxdocs-core": { group: "ngxdocs" },
    "ngxdocs-ui": { group: "ngxdocs" },
  },
  plugins: [
    github({
      repo: "tarkaworks/ngxdocs",
      versionPr: {
        base: "main",
      },
    }),
  ],
});

if (import.meta.main) {
  const publishWithDiagnostics = async () => {
    try {
      return (await paper.publish()) as PublishPlan;
    } catch (error) {
      const failures = error instanceof AggregateError ? error.errors : [error];

      console.error(
        failures
          .map((failure, index) => {
            const message =
              failure instanceof Error ? failure.message : String(failure);
            return `Publish failure ${index + 1}:\n${message}`;
          })
          .join("\n\n")
      );
      throw error;
    }
  };

  const shouldPublish =
    process.argv[2] === "ci" ||
    (process.argv[2] === "publish" && !process.argv.includes("--dry-run"));

  await runCli(paper, shouldPublish ? { publish: publishWithDiagnostics } : {});
}
