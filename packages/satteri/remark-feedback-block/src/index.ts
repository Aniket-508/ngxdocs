import { defineSatteriTransform } from "@ngxdocs/satteri";
export interface RemarkFeedbackBlockOptions {
  label?: string;
}
export function remarkFeedbackBlock(options: RemarkFeedbackBlockOptions = {}) {
  return defineSatteriTransform("remark-feedback-block", (value) =>
    value.replace(
      /<!-- feedback -->/g,
      `<div data-feedback>${options.label ?? "Was this helpful?"}</div>`,
    ),
  );
}
