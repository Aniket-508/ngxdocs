import { schemaToString as stringifySchema } from "@ngxdocs/api-docs";
import type { JsonSchema } from "@ngxdocs/api-docs";
export enum FormatFlags {
  None = 0,
  Required = 1,
  ReadOnly = 2,
}
export function schemaToString(
  value: JsonSchema,
  _flags: FormatFlags = FormatFlags.None
): string {
  return stringifySchema(value);
}
