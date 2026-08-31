import { dirname } from "node:path";

import { getManualInstallation } from "./manual-installation";
import type { RegistryContext } from "./manual-installation";

export * from "./manual-installation";
export * from "./types";
export * from "./commands";

export interface SpartanRegistryOptions {
  /** Absolute or project-relative path to registry.json. */
  registryPath: string;
}

export function createSpartanDocs(options: SpartanRegistryOptions) {
  const context: RegistryContext = {
    directory: dirname(options.registryPath),
    registryPath: options.registryPath,
  };
  return {
    getManualInstallation: getManualInstallation.bind(context),
  };
}
