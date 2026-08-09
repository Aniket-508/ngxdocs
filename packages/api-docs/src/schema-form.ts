import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
} from "@angular/core";

import { composeSchema, sampleFromSchema, validateSchemaValue } from "./index";
import type { JsonSchema, SchemaValidationIssue } from "./index";

export interface JsonSchemaFormField {
  readonly path: string;
  readonly label: string;
  readonly schema: JsonSchema;
  readonly required: boolean;
}

export function getSchemaFormFields(
  schema: JsonSchema,
  document: JsonSchema = schema,
  prefix = ""
): JsonSchemaFormField[] {
  const resolved = composeSchema(schema, document);
  const required = new Set(resolved.required ?? []);
  return Object.entries(resolved.properties ?? {}).flatMap(
    ([name, property]) => {
      const value = composeSchema(property, document);
      const path = prefix ? `${prefix}.${name}` : name;
      const field: JsonSchemaFormField = {
        label: value.title ?? name,
        path,
        required: required.has(name),
        schema: value,
      };
      return value.properties
        ? [field, ...getSchemaFormFields(value, document, path)]
        : [field];
    }
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-json-schema-form" },
  selector: "ngxdocs-json-schema-form",
  styles: `
    form,
    label {
      display: grid;
      gap: 0.35rem;
    }
    form {
      gap: 0.9rem;
    }
    label {
      margin-inline-start: calc(attr(data-depth type(<number>), 0) * 1rem);
    }
    label > span {
      font-weight: 650;
    }
    small {
      color: var(--fg-muted);
    }
    input,
    select,
    textarea {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 0.45rem;
      padding: 0.55rem 0.65rem;
      background: var(--bg);
      color: inherit;
    }
    input[type="checkbox"] {
      width: 1rem;
    }
    textarea {
      min-height: 6rem;
      font-family: ui-monospace, monospace;
    }
    strong,
    em {
      color: var(--brand);
    }
    em {
      font-size: 0.75rem;
    }
  `,
  template: `
    <form (submit)="$event.preventDefault()" novalidate>
      @for (field of fields(); track field.path) {
        <label [attr.data-depth]="field.path.split('.').length - 1">
          <span>
            {{ field.label }}
            @if (field.required) {
              <strong aria-label="required">*</strong>
            }
          </span>
          @if (field.schema.description) {
            <small>{{ field.schema.description }}</small>
          }
          @if (field.schema.enum?.length) {
            <select
              [value]="stringValue(field.path)"
              (change)="
                setField(
                  field.path,
                  enumValue(field, $any($event.target).value)
                )
              "
            >
              @if (!field.required) {
                <option value="">Unset</option>
              }
              @for (option of field.schema.enum; track $index) {
                <option [value]="$index">{{ option }}</option>
              }
            </select>
          } @else if (field.schema.type === "boolean") {
            <input
              type="checkbox"
              [checked]="fieldValue(field.path) === true"
              (change)="setField(field.path, $any($event.target).checked)"
            />
          } @else if (
            field.schema.type === "number" || field.schema.type === "integer"
          ) {
            <input
              type="number"
              [value]="fieldValue(field.path) ?? ''"
              [min]="field.schema.minimum"
              [max]="field.schema.maximum"
              [step]="field.schema.type === 'integer' ? 1 : 'any'"
              (input)="
                setNumber(
                  field.path,
                  $any($event.target).value,
                  field.schema.type
                )
              "
            />
          } @else if (
            field.schema.type === "array" || field.schema.type === "object"
          ) {
            <textarea
              [value]="jsonValue(field.path)"
              (change)="setJson(field.path, $any($event.target).value)"
            ></textarea>
          } @else {
            <input
              [type]="field.schema.format === 'email' ? 'email' : 'text'"
              [value]="fieldValue(field.path) ?? ''"
              [minLength]="field.schema.minLength"
              [maxLength]="field.schema.maxLength"
              [pattern]="field.schema.pattern"
              (input)="setField(field.path, $any($event.target).value)"
            />
          }
          @for (
            issue of fieldIssues(field.path);
            track issue.path + issue.message
          ) {
            <em role="alert">{{ issue.message }}</em>
          }
        </label>
      }
    </form>
  `,
})
export class JsonSchemaForm {
  readonly schema = input.required<JsonSchema>();
  readonly document = input<JsonSchema>();
  readonly value = model<unknown>();
  readonly fields = computed(() =>
    getSchemaFormFields(this.schema(), this.document() ?? this.schema())
  );
  readonly issues = computed(() =>
    validateSchemaValue(
      this.value(),
      this.schema(),
      this.document() ?? this.schema()
    )
  );

  constructor() {
    effect(() => {
      if (this.value() === undefined) {
        this.value.set(
          sampleFromSchema(this.schema(), this.document() ?? this.schema())
        );
      }
    });
  }

  fieldValue(path: string): unknown {
    return readPath(this.value(), path);
  }

  fieldIssues(path: string): SchemaValidationIssue[] {
    return this.issues().filter(
      (issue) => issue.path === path || issue.path.startsWith(`${path}.`)
    );
  }

  stringValue(path: string): string {
    const field = this.fields().find((item) => item.path === path);
    const index =
      field?.schema.enum?.findIndex((item) =>
        Object.is(item, this.fieldValue(path))
      ) ?? -1;
    return index < 0 ? "" : String(index);
  }

  jsonValue(path: string): string {
    const value = this.fieldValue(path);
    return value === undefined ? "" : JSON.stringify(value, null, 2);
  }

  enumValue(field: JsonSchemaFormField, index: string): unknown {
    return index === "" ? undefined : field.schema.enum?.[Number(index)];
  }

  setNumber(path: string, value: string, type: JsonSchema["type"]): void {
    const parsed = value === "" ? undefined : Number(value);
    this.setField(
      path,
      type === "integer" && parsed !== undefined ? Math.trunc(parsed) : parsed
    );
  }

  setJson(path: string, source: string): void {
    try {
      this.setField(path, source.trim() ? JSON.parse(source) : undefined);
    } catch {
      // The textarea remains editable while invalid JSON is being composed.
    }
  }

  setField(path: string, value: unknown): void {
    this.value.set(writePath(this.value(), path, value));
  }
}

function readPath(value: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (current, key) =>
        current && typeof current === "object"
          ? (current as Record<string, unknown>)[key]
          : undefined,
      value
    );
}

function writePath(value: unknown, path: string, next: unknown): unknown {
  const keys = path.split(".");
  const root = value && typeof value === "object" ? structuredClone(value) : {};
  let cursor = root as Record<string, unknown>;
  for (const key of keys.slice(0, -1)) {
    const current = cursor[key];
    cursor[key] = current && typeof current === "object" ? current : {};
    cursor = cursor[key] as Record<string, unknown>;
  }
  const finalKey = keys.at(-1);
  if (!finalKey) {
    return root;
  }
  if (next === undefined) {
    delete cursor[finalKey];
  } else {
    cursor[finalKey] = next;
  }
  return root;
}
