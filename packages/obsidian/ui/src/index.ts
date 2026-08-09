import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";

export type ObsidianCalloutType =
  | "info"
  | "warn"
  | "warning"
  | "tip"
  | "error"
  | "success";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-type]": "normalizedType()",
    class: "ngxdocs-obsidian-callout",
  },
  selector: "ngxdocs-obsidian-callout",
  template: `<ng-content />`,
})
export class ObsidianCallout {
  readonly type = input<ObsidianCalloutType>("info");
  readonly normalizedType = computed(() => {
    const value = this.type();
    if (value === "warn") {
      return "warning";
    }
    if (value === "tip") {
      return "info";
    }
    return value;
  });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-obsidian-callout-title" },
  selector: "ngxdocs-obsidian-callout-title",
  template: `<strong><ng-content /></strong>`,
})
export class ObsidianCalloutTitle {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-obsidian-callout-body" },
  selector: "ngxdocs-obsidian-callout-body",
  template: `<div><ng-content /></div>`,
})
export class ObsidianCalloutBody {}
