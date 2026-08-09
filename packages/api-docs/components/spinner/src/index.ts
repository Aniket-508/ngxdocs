import { ChangeDetectionStrategy, Component } from "@angular/core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-label": "Loading", role: "status" },
  selector: "ngxdocs-api-spinner",
  template: `<span aria-hidden="true">◌</span>`,
})
export class Spinner {}
