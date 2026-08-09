import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
} from "@angular/core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-api-popover",
  template: `<button type="button" (click)="open.set(!open())">
      {{ label() }}
    </button>
    @if (open()) {
      <div role="dialog"><ng-content /></div>
    }`,
})
export class Popover {
  readonly label = input("Open");
  readonly open = signal(false);
}
export {
  Popover as PopoverTrigger,
  Popover as PopoverContent,
  Popover as PopoverClose,
};
