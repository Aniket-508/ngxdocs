import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { SchemaForm, type SchemaFormSchema, type SchemaFormValue } from "@ngxdocs/schema-form";
import { formatAddCommand } from "@ngxdocs/shadcn/commands";
import { Snippet } from "@ngxdocs/shadcn/rsc";
import { ngxdocsTypographyTokens } from "@ngxdocs/tailwind";
import { versionCatalog } from "create-ngxdocs-versions";
import { DocSeo } from "../../seo";

@Component({
  imports: [SchemaForm, Snippet],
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
    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    code {
      font-family: var(--font-mono);
    }
    dl {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0.45rem 0.75rem;
    }
    dt {
      font-weight: 650;
    }
    dd {
      margin: 0;
      color: var(--fg-muted);
    }
  `,
  template: `
    <article class="prose max-w-none" data-framework-toolkit>
      <h1>Angular framework toolkit</h1>
      <p class="lead">
        Live schema forms, copy-owned component registry commands, reusable Tailwind typography, and
        the project-template version catalog.
      </p>
    </article>

    <section class="grid">
      <article class="card" data-shadcn-registry>
        <h2>Component registry</h2>
        <p>Copy the Angular tabs primitive into your application:</p>
        <ngxdocs-installation-snippet [item]="installSnippet" />
      </article>
      <article class="card" data-tailwind-plugin>
        <h2>Semantic typography</h2>
        <dl>
          @for (token of typographyEntries; track token[0]) {
            <dt>{{ token[0] }}</dt>
            <dd>
              <code>{{ token[1] }}</code>
            </dd>
          }
        </dl>
      </article>
      <article class="card" data-version-catalog>
        <h2>Template catalog</h2>
        <strong>{{ packageCount }}</strong> synchronized dependency versions
        <p>
          <code>Angular {{ angularVersion }}</code> · <code>Analog {{ analogVersion }}</code>
        </p>
      </article>
    </section>

    <section class="card" data-schema-form>
      <h2>Schema-driven Angular form</h2>
      <ngxdocs-schema-form
        [schema]="schema"
        [value]="formValue()"
        (valueChange)="formValue.set($event)"
        submitLabel="Generate project"
        (submit)="lastSubmission.set($event)"
      />
      <h3>Live value</h3>
      <pre><code>{{ json(formValue()) }}</code></pre>
      @if (lastSubmission()) {
        <p role="status">Valid configuration submitted.</p>
      }
    </section>
  `,
})
export default class FrameworkToolkitPage {
  readonly addCommands = formatAddCommand(["tabs"]);
  readonly installSnippet = {
    kind: "dependencies" as const,
    lang: "bash" as const,
    codeTabs: this.addCommands,
    dependencies: ["tabs"],
  };
  readonly typographyEntries = Object.entries(ngxdocsTypographyTokens);
  readonly packageCount = Object.keys(versionCatalog).length;
  readonly angularVersion = versionCatalog["@angular/core"];
  readonly analogVersion = versionCatalog["@analogjs/platform"];
  readonly formValue = signal<SchemaFormValue>({
    name: "my-docs",
    packageManager: "pnpm",
    strict: true,
    tags: ["angular", "analog"],
  });
  readonly lastSubmission = signal<unknown>(null);
  readonly schema: SchemaFormSchema = {
    type: "object",
    title: "Project configuration",
    description: "The form controls and validators are generated from this schema.",
    required: ["name", "packageManager"],
    properties: {
      name: { title: "Project name", type: "string", pattern: "^[a-z][a-z0-9-]+$" },
      packageManager: {
        title: "Package manager",
        type: "string",
        enum: ["pnpm", "npm", "yarn", "bun"],
      },
      strict: { title: "Strict TypeScript", type: "boolean", default: true },
      tags: { title: "Search tags", type: "array", maxItems: 5, items: { type: "string" } },
    },
  };

  readonly json = (value: unknown): string => JSON.stringify(value, null, 2);

  constructor() {
    inject(DocSeo).apply(
      "framework-toolkit",
      {
        title: "Angular framework toolkit",
        description:
          "Schema forms, copy-owned Angular components, Tailwind typography, and synchronized template versions.",
      },
      null,
    );
  }
}
