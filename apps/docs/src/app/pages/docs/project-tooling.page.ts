import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { BaseCallout } from "@ngxdocs/base-ui/components/callout";
import { BaseTabs, type BaseTabItem } from "@ngxdocs/base-ui/components/tabs";
import { builtInRegistry, createRegistryPlan } from "@ngxdocs/cli";
import { createProjectPlan } from "create-ngxdocs-app/plan";
import { createPreviewPlan } from "ngxdocs-preview";
import { configSchema, defineConfig } from "ngxdocs-preview/config";
import { pythonModuleToMarkdown, type PythonModule } from "ngxdocs-python/convert";
import { PyFunction } from "ngxdocs-python/components";
import { DocSeo } from "../../seo";

@Component({
  imports: [BaseCallout, BaseTabs, PyFunction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: grid;
      gap: 1.5rem;
    }
    .grid {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    }
    .card {
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem;
      overflow: auto;
    }
    ngxdocs-base-callout {
      display: block;
      border-inline-start: 0.25rem solid var(--brand);
      padding: 0.75rem 1rem;
    }
    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    code {
      font-family: var(--font-mono);
    }
  `,
  template: `
    <article class="prose max-w-none" data-project-tooling>
      <h1>Project and runtime tooling</h1>
      <p class="lead">
        Headless Angular UI, an Analog project creator, instant content preview, and Python API
        reference generation.
      </p>
    </article>

    <section class="card" data-base-ui>
      <h2>Headless UI and slots</h2>
      <ngxdocs-base-callout type="tip" title="Bring your own styling">
        Semantic Angular primitives expose layout, page, sidebar, tabs, callout, code, card, and
        step contracts without a visual theme.
      </ngxdocs-base-callout>
      <ngxdocs-base-tabs [items]="tabs" label="Framework modes" />
    </section>

    <section class="grid">
      <article class="card" data-create-app>
        <h2>create-ngxdocs-app</h2>
        <strong>{{ projectPlan.files.length }}</strong> generated files ·
        <code>{{ projectPlan.template }}</code> template
        <pre><code>{{ projectPlan.installCommand.join(" ") }}</code></pre>
        <small>Plugin pipeline: {{ creatorPlugins }}</small>
      </article>
      <article class="card" data-cli-registry>
        <h2>Remote-ready component registry</h2>
        <strong>{{ registryCount }}</strong> installable components
        <pre><code>{{ registryPreview }}</code></pre>
        <small>
          {{ cliFramework }} config · <code>{{ cliComponentsDir }}</code> · {{ cliInstaller }}
        </small>
      </article>
      <article class="card" data-preview>
        <h2>Instant preview</h2>
        <p>File watching, Markdown rendering, SSE reload, and a Vite custom update event.</p>
        <pre><code>{{ previewPlan.url }}{{ previewPlan.basePath }}</code></pre>
        <small>{{ previewConfig.content.projects?.length }} configured content project</small>
      </article>
      <article class="card" data-python>
        <h2>Python introspection</h2>
        <p>
          Runtime module discovery converts signatures, classes, methods, parameters, and
          docstrings.
        </p>
        <pre><code>{{ pythonMarkdown }}</code></pre>
        <ngxdocs-py-function name="build_docs" type="build_docs(source: str) -> str">
          Angular rendering for Fumadocs-compatible Python output.
        </ngxdocs-py-function>
      </article>
    </section>
  `,
})
export default class ProjectToolingPage {
  readonly tabs: BaseTabItem[] = [
    { id: "docs", label: "Docs", panel: "Docs layout slots" },
    { id: "notebook", label: "Notebook", panel: "Notebook layout slots" },
    { id: "flux", label: "Flux", panel: "Flux layout slots" },
  ];
  readonly projectPlan = createProjectPlan({
    name: "angular-handbook",
    cwd: "/workspace",
    packageManager: "pnpm",
    template: "docs",
  });
  readonly creatorPlugins = import.meta.env["NGX_DOCS_CREATE_APP_PLUGINS"];
  readonly registryCount = builtInRegistry.components.length;
  readonly registryPreview = createRegistryPlan(["image-zoom", "page-actions"])
    .map((file) => file.path)
    .join("\n");
  readonly cliFramework = import.meta.env["NGX_DOCS_CLI_FRAMEWORK"];
  readonly cliComponentsDir = import.meta.env["NGX_DOCS_CLI_COMPONENTS_DIR"];
  readonly cliInstaller = import.meta.env["NGX_DOCS_CLI_INSTALLER"];
  readonly previewPlan = createPreviewPlan({
    root: "/workspace/angular-handbook",
    contentDir: "src/content",
  });
  readonly previewConfig = configSchema.parse(
    defineConfig({
      content: {
        projects: [{ name: "handbook", dir: "src/content" }],
      },
    }),
  );
  readonly pythonModule: PythonModule = {
    name: "ngxdocs.demo",
    qualifiedName: "ngxdocs.demo",
    kind: "module",
    docstring: "Angular documentation helpers.",
    members: [
      {
        name: "Client",
        qualifiedName: "ngxdocs.demo.Client",
        kind: "class",
        signature: "Client(token: str)",
        docstring: "A documented Python client.",
      },
    ],
  };
  readonly pythonMarkdown = pythonModuleToMarkdown(this.pythonModule);

  constructor() {
    inject(DocSeo).apply(
      "project-tooling",
      {
        title: "Project and runtime tooling",
        description: "Headless UI, project creation, instant preview, and Python documentation.",
      },
      null,
    );
  }
}
