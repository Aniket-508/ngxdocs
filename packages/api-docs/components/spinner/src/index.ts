import { ChangeDetectionStrategy, Component } from "@angular/core";
@Component({
  selector: "ngxdocs-api-spinner",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "status", "aria-label": "Loading" },
  template: `<span aria-hidden="true">◌</span>`,
})
export class Spinner {}
