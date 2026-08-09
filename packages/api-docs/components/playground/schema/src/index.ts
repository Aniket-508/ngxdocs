import { composeSchema, flattenSchema } from "@ngxdocs/api-docs";
import type { JsonSchema } from "@ngxdocs/api-docs";
export interface SchemaScope {
  schema: JsonSchema;
  document?: JsonSchema;
}
export interface FieldInfo {
  name: string;
  required: boolean;
  schema: JsonSchema;
}
export const anyFields = {
  array: [],
  boolean: false,
  number: 0,
  object: {},
  string: "",
};
export function useResolvedSchema(raw: JsonSchema, document: JsonSchema = raw) {
  return composeSchema(raw, document);
}
export function useFieldInfo(
  scope: SchemaScope,
  name: string
): FieldInfo | undefined {
  const schema = scope.schema.properties?.[name];
  return schema
    ? { name, required: scope.schema.required?.includes(name) ?? false, schema }
    : undefined;
}
export function useSchemaUtils(scope: SchemaScope) {
  return {
    fields: flattenSchema(scope.schema, scope.document ?? scope.schema),
  };
}
export class SchemaProvider {
  constructor(readonly scope: SchemaScope) {}
}
export function useSchemaContext(provider: SchemaProvider): SchemaScope {
  return provider.scope;
}
