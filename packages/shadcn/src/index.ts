import { dirname } from "node:path";
import { getManualInstallation, type RegistryContext } from "./manual-installation";

export * from "./manual-installation";
export * from "./types";
export * from "./commands";

export interface ShadcnRegistryOptions {
  /** Absolute or project-relative path to registry.json. */
  registryPath: string;
}

export function createShadcnDocs(options: ShadcnRegistryOptions) {
  const context: RegistryContext = {
    registryPath: options.registryPath,
    directory: dirname(options.registryPath),
  };
  return {
    getManualInstallation: getManualInstallation.bind(context),
  };
}
