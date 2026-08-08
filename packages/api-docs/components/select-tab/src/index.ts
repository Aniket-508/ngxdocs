import { ChangeDetectionStrategy, Component, input, model } from "@angular/core";
@Component({
  selector: "ngxdocs-select-tabs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section>
    <div role="tablist">
      @for (tab of tabs(); track tab) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="value() === tab"
          (click)="value.set(tab)"
        >
          {{ tab }}
        </button>
      }
    </div>
    <ng-content />
  </section>`,
})
export class SelectTabs {
  readonly tabs = input<string[]>([]);
  readonly value = model("");
}
export { SelectTabs as SelectTab, SelectTabs as SelectTabTrigger };
