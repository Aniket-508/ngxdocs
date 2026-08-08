import { validateSchemaValue, type JsonSchema, type JsonSchemaType } from "@ngxdocs/api-docs";
export function typeMatches(value: unknown, type: JsonSchemaType): boolean {
  return validateSchemaValue(value, { type }).length === 0;
}
export function matchesSchema(schema: JsonSchema, value: unknown): boolean {
  return validateSchemaValue(value, schema).length === 0;
}
