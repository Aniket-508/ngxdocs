import type { MarkedExtension } from "marked";

import { admonitionExtension } from "./admonition.js";
import { stepsExtension } from "./steps.js";
import { mdxTabsExtension } from "./tabs.js";

export interface MarkdownPresetOptions {
  admonitions?: boolean;
  tabs?: boolean;
  steps?: boolean;
  extensions?: readonly MarkedExtension[];
}

export function createMarkdownPreset(
  options: MarkdownPresetOptions = {}
): MarkedExtension[] {
  return [
    ...(options.admonitions === false ? [] : [admonitionExtension]),
    ...(options.tabs === false ? [] : [mdxTabsExtension]),
    ...(options.steps === false ? [] : [stepsExtension]),
    ...(options.extensions ?? []),
  ];
}
