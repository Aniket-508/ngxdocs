import type { Type } from "@angular/core";
import { AsyncApiReference } from "@ngxdocs/asyncapi";
import type {
  AsyncApiDocument,
  AsyncApiOperationEntry,
} from "@ngxdocs/asyncapi";

export interface GenerateTypeScriptDefinitionsContext {
  readOnly: boolean;
  writeOnly: boolean;
  ctx: { schema: AsyncApiDocument };
}

export interface CreateAsyncAPIPageOptions {
  generateTypeScriptDefinitions?:
    | ((
        schema: Record<string, unknown>,
        ctx: GenerateTypeScriptDefinitionsContext
      ) => string | undefined | Promise<string | undefined>)
    | false;
  storageKeyPrefix?: string;
  content?: {
    renderPageLayout?: (
      operations: readonly AsyncApiOperationEntry[]
    ) => unknown;
    renderOperationLayout?: (operation: AsyncApiOperationEntry) => unknown;
  };
  schemaUI?: { showExample?: boolean };
}

export type AsyncAPIPageProps =
  | AsyncAPIPageProps_Spec
  | AsyncAPIPageProps_Preloaded;

export interface AsyncAPIPageProps_Spec {
  document?: string;
  payload: { bundled: AsyncApiDocument };
}

export interface AsyncAPIPageProps_Preloaded {
  document: string;
  preloaded: { docs: Record<string, AsyncApiDocument>; proxyUrl?: string };
}

/** Return the Angular reference component configured for AsyncAPI page rendering. */
export function createAsyncAPIPage(
  _options: CreateAsyncAPIPageOptions = {}
): Type<AsyncApiReference> {
  return AsyncApiReference;
}

export { AsyncApiReference };
