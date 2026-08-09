import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { JsonSchemaView } from "@ngxdocs/api-docs";
import type { JsonSchema } from "@ngxdocs/api-docs";
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [JsonSchemaView],
  selector: "ngxdocs-schema-ui",
  template: `<ngxdocs-json-schema [schema]="schema()" [title]="name()" />`,
})
export class SchemaUI {
  readonly schema = input.required<JsonSchema>();
  readonly name = input<string>();
  readonly required = input(false);
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-inline-tag",
  template: `<span><ng-content /></span>`,
})
export class InlineTag {}
export { InlineTag as BlockTag };
