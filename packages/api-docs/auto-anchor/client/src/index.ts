import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { anchorSegments } from "@ngxdocs/api-docs/auto-anchor";
export function useAnchorId(segments: string[] | false): string | null {
  return segments === false ? null : anchorSegments(...segments);
}
@Component({
  selector: "ngxdocs-anchor-section",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.id]": "id()" },
  template: `<ng-content />`,
})
export class AnchorSection {
  readonly segments = input<string[]>([]);
  readonly id = computed(() => useAnchorId(this.segments()));
}
