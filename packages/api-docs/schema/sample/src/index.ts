import { sampleFromSchema, type JsonSchema } from "@ngxdocs/api-docs";
export interface JsonSchemaSampleOptions {
  document?: JsonSchema;
}
export function sample(schema: JsonSchema, options: JsonSchemaSampleOptions = {}): unknown {
  return sampleFromSchema(schema, options.document ?? schema);
}
