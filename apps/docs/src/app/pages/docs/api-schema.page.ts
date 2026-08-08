import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { JsonSchemaForm } from "@ngxdocs/api-docs";
import { AnchorSection } from "@ngxdocs/api-docs/auto-anchor/client";
import { Schema } from "@ngxdocs/api-docs/components/schema";
import type { JsonSchema } from "@ngxdocs/api-docs/schema";
import { sample } from "@ngxdocs/api-docs/schema/sample";
import { DocSeo } from "../../seo";

@Component({
  imports: [AnchorSection, JsonPipe, JsonSchemaForm, Schema],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="min-w-0 py-2">
      <ngxdocs-anchor-section [segments]="['schema', 'package-manifest']">
        <ngxdocs-json-schema [schema]="schema" title="Package manifest" />
        <h2>Interactive schema form</h2>
        <ngxdocs-json-schema-form
          [schema]="schema"
          [value]="formValue()"
          (valueChange)="formValue.set($event)"
        />
        <pre><code>{{ formValue() | json }}</code></pre>
        <p>
          Deterministic sample: <code>{{ schemaSample | json }}</code>
        </p>
      </ngxdocs-anchor-section>
    </article>
  `,
})
export default class ApiSchemaPage {
  readonly formValue = signal<unknown>(undefined);
  readonly schema: JsonSchema = {
    title: "Package manifest",
    description: "The package metadata returned by the ngxdocs registry API.",
    type: "object",
    required: ["name", "version"],
    properties: {
      name: { type: "string", description: "The public npm package name." },
      version: { type: "string", pattern: "^\\d+\\.\\d+\\.\\d+$" },
      private: { type: "boolean", default: false },
      maintainers: {
        type: "array",
        items: {
          type: "object",
          required: ["email"],
          properties: {
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["owner", "maintainer"] },
          },
        },
      },
    },
  };
  readonly schemaSample = sample(this.schema);

  constructor() {
    inject(DocSeo).apply(
      "api-schema",
      {
        title: "JSON Schema reference",
        description: "Schema rendering and deterministic examples from @ngxdocs/api-docs.",
      },
      null,
    );
  }
}
