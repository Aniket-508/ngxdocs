import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { OpenApiDocument } from "ngxdocs-openapi";

export interface ScalarOptions {
  theme?: "default" | "purple" | "moon";
  hideModels?: boolean;
}
export function scalarConfig(
  document: OpenApiDocument,
  options: ScalarOptions = {}
) {
  return { spec: { content: document }, ...options };
}
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-openapi-scalar",
  template: `<section data-scalar>
    <h2>{{ document().info.title }}</h2>
    <p>Scalar-compatible OpenAPI {{ document().openapi }}</p>
    <code>{{ config() }}</code>
  </section>`,
})
export class ScalarReference {
  readonly document = input.required<OpenApiDocument>();
  readonly options = input<ScalarOptions>({});
  readonly config = computed(() =>
    JSON.stringify(scalarConfig(this.document(), this.options()))
  );
}
