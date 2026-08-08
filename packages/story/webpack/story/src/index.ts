import { transformStoryFile } from "@ngxdocs/story/vite";

export interface StoryLoaderOptions {
  tsconfigPath?: string;
}

interface LoaderContext {
  resourcePath: string;
  cacheable(value?: boolean): void;
  async(): (error?: Error, result?: string) => void;
}

export default function storyLoader(this: LoaderContext, source: string): void {
  this.cacheable(true);
  const callback = this.async();
  try {
    callback(undefined, transformStoryFile(source, this.resourcePath).code);
  } catch (error) {
    callback(error instanceof Error ? error : new Error(String(error)));
  }
}
