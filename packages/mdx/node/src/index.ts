export interface NodeLoaderOptions {
  configPath?: string;
  outDir?: string;
  plugins?: unknown[];
}

let currentOptions: NodeLoaderOptions | undefined;
export function register(options: NodeLoaderOptions = {}): () => void {
  currentOptions = { ...options };
  return () => {
    currentOptions = undefined;
  };
}
export function getRegisteredOptions(): NodeLoaderOptions | undefined {
  return currentOptions;
}
