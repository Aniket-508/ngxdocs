import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { anchorSegments } from "@ngxdocs/api-docs/auto-anchor";

export function useAnchorId(segments: string[] | false): string | null {
  return segments === false ? null : anchorSegments(...segments);
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.id]": "id()" },
  selector: "ngxdocs-anchor-section",
  template: `<ng-content />`,
})
export class AnchorSection {
  readonly segments = input<string[]>([]);
  readonly id = computed(() => useAnchorId(this.segments()));
}
