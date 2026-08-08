import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { JsonSchemaView, type JsonSchema } from "@ngxdocs/api-docs";
@Component({
  selector: "ngxdocs-schema-ui",
  imports: [JsonSchemaView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ngxdocs-json-schema [schema]="schema()" [title]="name()" />`,
})
export class SchemaUI {
  readonly schema = input.required<JsonSchema>();
  readonly name = input<string>();
  readonly required = input(false);
}
@Component({
  selector: "ngxdocs-inline-tag",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span><ng-content /></span>`,
})
export class InlineTag {}
export { InlineTag as BlockTag };
