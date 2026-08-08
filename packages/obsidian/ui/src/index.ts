import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";

export type ObsidianCalloutType = "info" | "warn" | "warning" | "tip" | "error" | "success";

@Component({
  selector: "ngxdocs-obsidian-callout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "ngxdocs-obsidian-callout",
    "[attr.data-type]": "normalizedType()",
  },
  template: `<ng-content />`,
})
export class ObsidianCallout {
  readonly type = input<ObsidianCalloutType>("info");
  readonly normalizedType = computed(() => {
    const value = this.type();
    if (value === "warn") return "warning";
    if (value === "tip") return "info";
    return value;
  });
}

@Component({
  selector: "ngxdocs-obsidian-callout-title",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-obsidian-callout-title" },
  template: `<strong><ng-content /></strong>`,
})
export class ObsidianCalloutTitle {}

@Component({
  selector: "ngxdocs-obsidian-callout-body",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-obsidian-callout-body" },
  template: `<div><ng-content /></div>`,
})
export class ObsidianCalloutBody {}
