import { dereferenceSchema } from "@ngxdocs/api-docs";
import type { JsonSchema } from "@ngxdocs/api-docs";
export function dereferenceShallow<T>(schema: T): T {
  return dereferenceSchema(schema as JsonSchema) as T;
}
export { dereferenceSchema };
