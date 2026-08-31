import type { TemplatePlugin } from "create-ngxdocs-app";

/** Ensure application code is generated under `src`, the Analog-native layout. */
export function analogUseSrc(): TemplatePlugin {
  return {
    name: "use-src",
    template(info) {
      return { ...info, appDir: "src" };
    },
  };
}
