import { story } from "@ngxdocs/story/vite";
import type { StoryPluginOptions } from "@ngxdocs/story/vite";

export interface AnalogStoryOptions extends StoryPluginOptions {
  filter?: RegExp;
}

export interface AnalogStoryConfig {
  plugins?: unknown[];
  [key: string]: unknown;
}

/** Compose the story transform into an Analog/Vite configuration. */
export function createAnalogStory(options: AnalogStoryOptions = {}) {
  return <Config extends AnalogStoryConfig>(
    config: Config = {} as Config
  ): Config => ({
    ...config,
    plugins: [...(config.plugins ?? []), story(options)],
  });
}
