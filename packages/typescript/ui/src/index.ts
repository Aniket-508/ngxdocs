import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
} from "@angular/core";
import type {
  BaseTypeTableProps,
  GenerateTypeTableOptions,
  GeneratedDoc,
  Generator,
} from "ngxdocs-typescript";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-type-table" },
  selector: "ngxdocs-type-table",
  styles: `
    :host {
      display: block;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
    }
    th,
    td {
      padding: 0.65rem 0.75rem;
      text-align: left;
      border-bottom: 1px solid var(--ngxdocs-border, #d4d4d8);
      vertical-align: top;
    }
    code {
      font-size: 0.8rem;
    }
    .deprecated {
      text-decoration: line-through;
    }
  `,
  template: `
    @for (doc of normalizedDocs(); track doc.id) {
      <section [attr.data-type-doc]="doc.name">
        <h3>{{ doc.name }}</h3>
        @if (doc.description) {
          <p>{{ doc.description }}</p>
        }
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            @for (entry of doc.entries; track entry.name) {
              <tr>
                <td>
                  <code [class.deprecated]="entry.deprecated"
                    >{{ entry.name }}{{ entry.required ? "" : "?" }}</code
                  >
                </td>
                <td>
                  <code>{{ entry.type }}</code>
                </td>
                <td>
                  {{ entry.description }}
                  @if (entry.defaultValue) {
                    <small>Default: {{ entry.defaultValue }}</small>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    }
  `,
})
export class TypeTable {
  readonly docs = input.required<GeneratedDoc | readonly GeneratedDoc[]>();
  readonly normalizedDocs = computed<readonly GeneratedDoc[]>(() => {
    const value = this.docs();
    return Array.isArray(value) ? value : [value as GeneratedDoc];
  });
}

export interface AutoTypeTableProps extends BaseTypeTableProps {
  generator: Generator;
  options?: GenerateTypeTableOptions;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TypeTable],
  selector: "ngxdocs-auto-type-table",
  template: `
    @if (error()) {
      <p role="alert">{{ error() }}</p>
    }
    @for (doc of docs(); track doc.id) {
      <ngxdocs-type-table [docs]="doc" />
    }
  `,
})
export class AutoTypeTable {
  readonly generator = input.required<Generator>();
  readonly path = input<string>();
  readonly name = input<string>();
  readonly type = input<string>();
  readonly options = input<GenerateTypeTableOptions>();
  readonly docs = signal<readonly GeneratedDoc[]>([]);
  readonly error = signal<string | null>(null);
  private generation = 0;

  constructor() {
    effect(() => {
      const generation = ++this.generation;
      const generator = this.generator();
      const props: BaseTypeTableProps = {
        name: this.name(),
        path: this.path(),
        type: this.type(),
      };
      void generator
        .generateTypeTable(props, this.options())
        .then((docs) => {
          if (generation !== this.generation) {
            return;
          }
          this.docs.set(docs);
          this.error.set(null);
        })
        .catch((error: unknown) => {
          if (generation !== this.generation) {
            return;
          }
          this.docs.set([]);
          this.error.set(
            error instanceof Error ? error.message : String(error)
          );
        });
    });
  }
}
