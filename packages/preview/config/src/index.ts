import { z } from "zod";

type Awaitable<T> = T | Promise<T>;
export type PreviewLayoutProps = Record<string, unknown>;

export const layoutConfigSchema = z.object({
  base: z
    .custom<() => Awaitable<PreviewLayoutProps>>()
    .refine((value) => typeof value === "function")
    .or(
      z
        .custom<PreviewLayoutProps>()
        .refine((value) => typeof value === "object" && value !== null)
    )
    .optional(),
  presets: z
    .object({
      md: z.literal(["docs", "flux"]).default("docs"),
    })
    .optional(),
});

export const projectConfigSchema = z.object({
  assetsDir: z.array(z.string()).optional(),
  dir: z.string(),
  include: z.array(z.string()).optional(),
  name: z.string(),
  watch: z.boolean().default(true),
});

export const contentConfigSchema = z.object({
  projects: z.array(projectConfigSchema).optional(),
  unsafe_disableFileSystemChecks: z.boolean().default(false),
});

export const aiConfigSchema = z.object({
  model: z.string().optional(),
  ratelimit: z.boolean().default(true),
});

export const configSchema = z.object({
  ai: aiConfigSchema.default(() => aiConfigSchema.parse({})),
  content: contentConfigSchema.default(() => contentConfigSchema.parse({})),
  layout: layoutConfigSchema.default(() => layoutConfigSchema.parse({})),
});

export type LayoutConfig = z.infer<typeof layoutConfigSchema>;
export type ContentConfig = z.infer<typeof contentConfigSchema>;
export type ProjectConfig = z.infer<typeof projectConfigSchema>;
export type AppConfig = z.input<typeof configSchema>;
export type ParsedAppConfig = z.output<typeof configSchema>;

export function defineConfig(config: AppConfig = {}): AppConfig {
  return config;
}
