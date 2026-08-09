import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkStepsOptions {
  steps?: string;
  step?: string;
}
export function remarkSteps(options: RemarkStepsOptions = {}) {
  return defineSatteriTransform("remark-steps", (value) =>
    value
      .replaceAll(/<Steps>/g, `<${options.steps ?? "ngxdocs-steps"}>`)
      .replaceAll(/<Step/g, `<${options.step ?? "ngxdocs-step"}`)
  );
}
