import { ChangeDetectionStrategy, Component, input, signal } from "@angular/core";
@Component({
  selector: "ngxdocs-accordions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="ngxdocs-api-docs"><ng-content /></div>`,
})
export class Accordions {}
@Component({
  selector: "ngxdocs-accordion-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-open]": "open()" },
  template: `<button type="button" (click)="open.set(!open())">{{ title() }}</button>
    @if (open()) {
      <div><ng-content /></div>
    }`,
})
export class AccordionItem {
  readonly title = input("");
  readonly open = signal(false);
}
export {
  AccordionItem as AccordionContent,
  AccordionItem as AccordionHeader,
  AccordionItem as AccordionTrigger,
};
