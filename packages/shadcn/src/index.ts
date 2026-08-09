import { dirname } from "node:path";

import { getManualInstallation } from "./manual-installation";
import type { RegistryContext } from "./manual-installation";

export * from "./manual-installation";
export * from "./types";
export * from "./commands";

export interface ShadcnRegistryOptions {
  /** Absolute or project-relative path to registry.json. */
  registryPath: string;
}

export function createShadcnDocs(options: ShadcnRegistryOptions) {
  const context: RegistryContext = {
    directory: dirname(options.registryPath),
    registryPath: options.registryPath,
  };
  return {
    getManualInstallation: getManualInstallation.bind(context),
  };
}
