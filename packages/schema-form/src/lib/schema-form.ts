import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  runInInjectionContext,
  untracked,
} from "@angular/core";
import type { AbstractControl, ValidatorFn } from "@angular/forms";
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  email,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required as signalRequired,
} from "@angular/forms/signals";
import { SignalFormControl } from "@angular/forms/signals/compat";

export interface SchemaFormSchema {
  title?: string;
  description?: string;
  type?: "object" | "array" | "string" | "number" | "integer" | "boolean";
  properties?: Record<string, SchemaFormSchema>;
  patternProperties?: Record<string, SchemaFormSchema>;
  additionalProperties?: boolean | SchemaFormSchema;
  items?: SchemaFormSchema;
  required?: readonly string[];
  enum?: readonly (string | number | boolean)[];
  default?: unknown;
  format?: string;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
}

export type SchemaFormValue = Record<string, unknown> | unknown[];

function createSignalControl(
  schema: SchemaFormSchema,
  value: unknown,
  isRequired: boolean
): AbstractControl {
  if (schema.type === "number" || schema.type === "integer") {
    const initial = typeof value === "number" ? value : null;
    return new SignalFormControl<number | null>(initial, (path) => {
      if (isRequired) {
        signalRequired(path);
      }
      if (schema.minimum !== undefined) {
        min(path, schema.minimum);
      }
      if (schema.maximum !== undefined) {
        max(path, schema.maximum);
      }
    });
  }

  if (schema.type === "boolean") {
    return new SignalFormControl<boolean>(
      typeof value === "boolean" ? value : false,
      (path) => {
        if (isRequired) {
          signalRequired(path);
        }
      }
    );
  }

  const initial = typeof value === "string" ? value : "";
  return new SignalFormControl<string>(initial, (path) => {
    if (isRequired) {
      signalRequired(path);
    }
    if (schema.pattern) {
      pattern(path, new RegExp(schema.pattern));
    }
    if (schema.format === "email") {
      email(path);
    }
    if (schema.minLength !== undefined) {
      minLength(path, schema.minLength);
    }
    if (schema.maxLength !== undefined) {
      maxLength(path, schema.maxLength);
    }
  });
}

function validatorsFor(
  schema: SchemaFormSchema,
  required = false
): ValidatorFn[] {
  const validators: ValidatorFn[] = [];
  if (required) {
    validators.push(Validators.required);
  }
  if (schema.pattern) {
    validators.push(Validators.pattern(schema.pattern));
  }
  if (schema.format === "email") {
    validators.push(Validators.email);
  }
  if (schema.minimum !== undefined) {
    validators.push(Validators.min(schema.minimum));
  }
  if (schema.maximum !== undefined) {
    validators.push(Validators.max(schema.maximum));
  }
  if (schema.minLength !== undefined) {
    validators.push(Validators.minLength(schema.minLength));
  }
  if (schema.maxLength !== undefined) {
    validators.push(Validators.maxLength(schema.maxLength));
  }
  return validators;
}

export function createSchemaControl(
  schema: SchemaFormSchema,
  value: unknown = schema.default,
  required = false
): AbstractControl {
  if (schema.type === "object" || schema.properties) {
    const source =
      typeof value === "object" && value !== null && !Array.isArray(value)
        ? value
        : {};
    const controls: Record<string, AbstractControl> = {};
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      controls[key] = createSchemaControl(
        child,
        (source as Record<string, unknown>)[key],
        schema.required?.includes(key) ?? false
      );
    }
    return new FormGroup(controls, {
      validators: validatorsFor(schema, required),
    });
  }
  if (schema.type === "array") {
    const values = Array.isArray(value)
      ? value
      : (Array.isArray(schema.default)
        ? schema.default
        : []);
    return new FormArray(
      values.map((item) => createSchemaControl(schema.items ?? {}, item)),
      { validators: validatorsFor(schema, required) }
    );
  }
  const fallback =
    schema.type === "boolean" ? false : (schema.type === "number" ? null : "");
  return new FormControl(value ?? fallback, {
    validators: validatorsFor(schema, required),
  });
}

/**
 * Build a Reactive Forms-compatible tree whose leaf controls use Angular Signal Forms rules.
 * This function must be called from an Angular injection context.
 */
export function createSignalSchemaControl(
  schema: SchemaFormSchema,
  value: unknown = schema.default,
  required = false
): AbstractControl {
  if (schema.type === "object" || schema.properties) {
    const source =
      typeof value === "object" && value !== null && !Array.isArray(value)
        ? value
        : {};
    const controls: Record<string, AbstractControl> = {};
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      controls[key] = createSignalSchemaControl(
        child,
        (source as Record<string, unknown>)[key],
        schema.required?.includes(key) ?? false
      );
    }
    return new FormGroup(controls, {
      validators: validatorsFor(schema, required),
    });
  }
  if (schema.type === "array") {
    const values = Array.isArray(value)
      ? value
      : (Array.isArray(schema.default)
        ? schema.default
        : []);
    return new FormArray(
      values.map((item) => createSignalSchemaControl(schema.items ?? {}, item)),
      { validators: validatorsFor(schema, required) }
    );
  }
  return createSignalControl(schema, value ?? schema.default, required);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-schema-form" },
  imports: [CommonModule, ReactiveFormsModule],
  selector: "ngxdocs-schema-form",
  styles: `
    :host {
      display: block;
    }
    form,
    fieldset {
      display: grid;
      gap: 1rem;
    }
    fieldset {
      border: 1px solid var(--border, #d4d4d8);
      border-radius: 0.75rem;
      padding: 1rem;
    }
    legend,
    label > span {
      font-weight: 600;
    }
    label {
      display: grid;
      gap: 0.35rem;
    }
    small {
      color: var(--fg-muted, #71717a);
    }
    input:not([type="checkbox"]),
    select {
      border: 1px solid var(--border, #d4d4d8);
      border-radius: 0.5rem;
      padding: 0.55rem 0.7rem;
      background: var(--bg, white);
      color: inherit;
    }
    input[type="checkbox"] {
      width: 1rem;
      height: 1rem;
    }
    button {
      justify-self: start;
      border: 1px solid var(--border, #d4d4d8);
      border-radius: 0.5rem;
      padding: 0.45rem 0.7rem;
      background: var(--bg-subtle, #f4f4f5);
      cursor: pointer;
    }
    .array-item {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.5rem;
      align-items: start;
    }
    .error {
      color: #dc2626;
      font-size: 0.8rem;
    }
  `,
  template: `
    <form [formGroup]="form()" (ngSubmit)="submit.emit(form().getRawValue())">
      <ng-container
        *ngTemplateOutlet="
          field;
          context: {
            $implicit: schema(),
            control: form(),
            name: schema().title ?? 'Configuration',
            required: false,
          }
        "
      />
      @if (showSubmit()) {
        <button type="submit" [disabled]="form().invalid">
          {{ submitLabel() }}
        </button>
      }
    </form>

    <ng-template
      #field
      let-node
      let-control="control"
      let-name="name"
      let-required="required"
    >
      @if (node.type === "object" || node.properties) {
        <fieldset [formGroup]="asGroup(control)">
          <legend>{{ node.title || name }}</legend>
          @if (node.description) {
            <small>{{ node.description }}</small>
          }
          @for (entry of entries(node.properties); track entry[0]) {
            <ng-container
              *ngTemplateOutlet="
                field;
                context: {
                  $implicit: entry[1],
                  control: asGroup(control).controls[entry[0]],
                  name: entry[0],
                  required: node.required?.includes(entry[0]) ?? false,
                }
              "
            />
          }
        </fieldset>
      } @else if (node.type === "array") {
        <fieldset>
          <legend>
            {{ node.title || label(name) }}{{ required ? " *" : "" }}
          </legend>
          @if (node.description) {
            <small>{{ node.description }}</small>
          }
          @for (
            item of asArray(control).controls;
            track item;
            let index = $index
          ) {
            <div class="array-item">
              <ng-container
                *ngTemplateOutlet="
                  field;
                  context: {
                    $implicit: node.items ?? {},
                    control: item,
                    name: name + ' ' + (index + 1),
                    required: false,
                  }
                "
              />
              <button
                type="button"
                (click)="removeArrayItem(asArray(control), index)"
              >
                Remove
              </button>
            </div>
          }
          <button
            type="button"
            (click)="addArrayItem(asArray(control), node.items ?? {})"
            [disabled]="
              node.maxItems !== undefined &&
              asArray(control).length >= node.maxItems
            "
          >
            Add item
          </button>
        </fieldset>
      } @else if (node.type === "boolean") {
        <label
          ><span
            ><input type="checkbox" [formControl]="asControl(control)" />
            {{ node.title || label(name) }}{{ required ? " *" : "" }}</span
          ></label
        >
      } @else {
        <label>
          <span>{{ node.title || label(name) }}{{ required ? " *" : "" }}</span>
          @if (node.description) {
            <small>{{ node.description }}</small>
          }
          @if (node.enum) {
            <select [formControl]="asControl(control)">
              @for (option of node.enum; track option) {
                <option [ngValue]="option">{{ option }}</option>
              }
            </select>
          } @else {
            <input
              [type]="inputType(node)"
              [formControl]="asControl(control)"
              [attr.placeholder]="node.format ?? null"
            />
          }
          @if (control.invalid && control.touched) {
            <span class="error">This value does not satisfy the schema.</span>
          }
        </label>
      }
    </ng-template>
  `,
})
export class SchemaForm {
  private readonly injector = inject(Injector);
  readonly schema = input.required<SchemaFormSchema>();
  readonly value = model<SchemaFormValue>({});
  readonly controlMode = input<"signal" | "reactive">("signal");
  readonly showSubmit = input(true);
  readonly submitLabel = input("Submit");
  readonly submit = output<unknown>();

  readonly form = computed(() => {
    const createControl =
      this.controlMode() === "signal"
        ? createSignalSchemaControl
        : createSchemaControl;
    const schema = this.schema();
    const value = untracked(this.value);
    return untracked(() =>
      runInInjectionContext(
        this.injector,
        () => createControl(schema, value) as FormGroup
      )
    );
  });

  constructor() {
    effect((cleanup) => {
      const form = this.form();
      const subscription = form.valueChanges.subscribe(() =>
        this.value.set(form.getRawValue())
      );
      cleanup(() => subscription.unsubscribe());
    });
  }

  entries(
    value?: Record<string, SchemaFormSchema>
  ): [string, SchemaFormSchema][] {
    return Object.entries(value ?? {});
  }

  asGroup(control: AbstractControl): FormGroup {
    return control as FormGroup;
  }

  asArray(control: AbstractControl): FormArray {
    return control as FormArray;
  }

  asControl(control: AbstractControl): FormControl {
    return control as FormControl;
  }

  addArrayItem(array: FormArray, schema: SchemaFormSchema): void {
    array.push(createSchemaControl(schema));
  }

  removeArrayItem(array: FormArray, index: number): void {
    array.removeAt(index);
  }

  inputType(schema: SchemaFormSchema): string {
    if (schema.type === "number" || schema.type === "integer") {
      return "number";
    }
    if (schema.format === "email") {
      return "email";
    }
    if (schema.format === "password") {
      return "password";
    }
    return "text";
  }

  label(value: string): string {
    return value
      .replaceAll(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/^./, (letter) => letter.toUpperCase());
  }
}
