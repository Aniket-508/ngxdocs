import { story } from "@ngxdocs/story/vite";
import type { StoryPluginOptions } from "@ngxdocs/story/vite";

export interface NextStoryOptions extends StoryPluginOptions {
  filter?: RegExp;
}

export interface AnalogStoryConfig {
  plugins?: unknown[];
  [key: string]: unknown;
}

/**
 * Compatibility name for the Fumadocs adapter. In ngxdocs this composes the
 * story transform into an Analog/Vite configuration.
 */
export function createNextStory(options: NextStoryOptions = {}) {
  return <Config extends AnalogStoryConfig>(
    config: Config = {} as Config
  ): Config => ({
    ...config,
    plugins: [...(config.plugins ?? []), story(options)],
  });
}

export const createAnalogStory = createNextStory;
