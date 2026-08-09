import type { JsonSchema } from "@ngxdocs/api-docs";
import { dereferenceSchema } from "@ngxdocs/api-docs";

export async function bundle<S extends object>(input: S | string): Promise<S> {
  const value = typeof input === "string" ? JSON.parse(input) : input;
  return dereferenceSchema(value as JsonSchema) as S;
}
