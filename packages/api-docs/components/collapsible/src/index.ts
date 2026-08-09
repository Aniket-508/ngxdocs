import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
} from "@angular/core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-collapsible",
  template: `<button type="button" (click)="open.set(!open())">
      {{ label() }}
    </button>
    @if (open()) {
      <ng-content />
    }`,
})
export class Collapsible {
  readonly label = input("Details");
  readonly open = signal(false);
}
export { Collapsible as CollapsibleTrigger, Collapsible as CollapsibleContent };
