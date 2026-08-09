import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from "@angular/core";
import type { JsonSchema } from "@ngxdocs/api-docs";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-object-input",
  template: `<fieldset>
    <legend>{{ label() }}</legend>
    <ng-content />
  </fieldset>`,
})
export class ObjectInput {
  readonly label = input("Object");
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-json-input",
  template: `<textarea
    [value]="value()"
    (input)="value.set($any($event.target).value)"
  ></textarea>`,
})
export class JsonInput {
  readonly value = model("{}");
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-field-input",
  template: `<label
    >{{ name()
    }}<input [value]="value()" (input)="value.set($any($event.target).value)"
  /></label>`,
})
export class FieldInput {
  readonly name = input("");
  readonly schema = input<JsonSchema>({});
  readonly value = model("");
}
export { ObjectInput as FieldSet };
