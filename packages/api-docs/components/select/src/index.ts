import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from "@angular/core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-api-select",
  template: `<label
    >{{ label()
    }}<select [value]="value()" (change)="value.set($any($event.target).value)">
      @for (option of options(); track option.value) {
        <option [value]="option.value">{{ option.label }}</option>
      }
    </select></label
  >`,
})
export class Select {
  readonly label = input("");
  readonly options = input<{ label: string; value: string }[]>([]);
  readonly value = model("");
}
export {
  Select as SelectTrigger,
  Select as SelectValue,
  Select as SelectContent,
  Select as SelectItem,
};
