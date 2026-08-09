import type { MdxPlugin } from "ngxdocs-mdx";

export interface JSONSchemaOptions {
  insert?: boolean;
  schema?: Record<string, unknown>;
}

export default function jsonSchema({
  insert = false,
  schema,
}: JSONSchemaOptions = {}): MdxPlugin<string> {
  return {
    name: "ngxdocs-json-schema",
    transform(value) {
      if (!insert || !schema) {
        return value;
      }
      return `${value}\n\n<!-- json-schema:${JSON.stringify(schema)} -->`;
    },
  };
}
