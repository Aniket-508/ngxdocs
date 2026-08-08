import { ChangeDetectionStrategy, Component, input, model } from "@angular/core";
import type { JsonSchema } from "@ngxdocs/api-docs";
@Component({
  selector: "ngxdocs-object-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<fieldset>
    <legend>{{ label() }}</legend>
    <ng-content />
  </fieldset>`,
})
export class ObjectInput {
  readonly label = input("Object");
}
@Component({
  selector: "ngxdocs-json-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<textarea
    [value]="value()"
    (input)="value.set($any($event.target).value)"
  ></textarea>`,
})
export class JsonInput {
  readonly value = model("{}");
}
@Component({
  selector: "ngxdocs-field-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label
    >{{ name() }}<input [value]="value()" (input)="value.set($any($event.target).value)"
  /></label>`,
})
export class FieldInput {
  readonly name = input("");
  readonly schema = input<JsonSchema>({});
  readonly value = model("");
}
export { ObjectInput as FieldSet };
