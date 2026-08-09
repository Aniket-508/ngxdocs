import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from "@angular/core";

export const labelVariants = {
  optional: "optional",
  required: "required",
} as const;
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-api-input",
  template: `<label
    >{{ label()
    }}<input
      [type]="type()"
      [value]="value()"
      (input)="value.set($any($event.target).value)"
  /></label>`,
})
export class Input {
  readonly label = input("");
  readonly type = input("text");
  readonly value = model("");
}
export type InputProps = Input;
