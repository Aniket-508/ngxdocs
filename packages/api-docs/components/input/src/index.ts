import { ChangeDetectionStrategy, Component, input, model } from "@angular/core";
export const labelVariants = { required: "required", optional: "optional" } as const;
@Component({
  selector: "ngxdocs-api-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label
    >{{ label()
    }}<input [type]="type()" [value]="value()" (input)="value.set($any($event.target).value)"
  /></label>`,
})
export class Input {
  readonly label = input("");
  readonly type = input("text");
  readonly value = model("");
}
export type InputProps = Input;
