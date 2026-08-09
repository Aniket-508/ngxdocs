import { server } from "ngxdocs-mdx/runtime/server";
import type { FileInfo, InternalTypeConfig } from "ngxdocs-mdx/runtime/types";

export interface LazyEntry<Data = unknown> {
  info: FileInfo;
  data: Data;
  hash?: string;
  load?: () => Promise<unknown>;
}

export type CreateDynamic<
  Config,
  TC extends InternalTypeConfig = InternalTypeConfig,
> = Awaited<ReturnType<typeof dynamic<Config, TC>>>;

export async function dynamic<
  Config,
  _TC extends InternalTypeConfig = InternalTypeConfig,
>(configExports: Config, _options: Record<string, unknown> = {}) {
  return { config: configExports, ...server<Config>() };
}
