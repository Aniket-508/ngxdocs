export type RegistryFileType =
  | "registry:ui"
  | "registry:component"
  | "registry:block"
  | "registry:directive"
  | "registry:service"
  | "registry:pipe"
  | "registry:guard"
  | "registry:lib"
  | string;

export interface AngularRegistryFile {
  path: string;
  type: RegistryFileType;
  target?: string;
  content?: string;
}

export interface AngularRegistryItem {
  name: string;
  type?: string;
  title?: string;
  description?: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files?: AngularRegistryFile[];
  docs?: string;
  envVars?: Record<string, string>;
  cssVars?: {
    theme?: Record<string, string>;
    light?: Record<string, string>;
    dark?: Record<string, string>;
  };
  css?: Record<string, unknown>;
  tailwind?: { config?: Record<string, unknown> };
}

export interface AngularRegistry {
  name?: string;
  homepage?: string;
  items: AngularRegistryItem[];
}
