import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface LLMsOptions {
  as?: string;
  headingIds?: boolean;
}
export function remarkLlms(options: LLMsOptions = {}) {
  return defineSatteriTransform("remark-llms", (value, context) => {
    context.data[options.as ?? "_markdown"] = value;
    return value;
  });
}
