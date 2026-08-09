import "@angular/compiler";
import { useAnchorId } from "../auto-anchor/client/src/index";
import { anchorIdStartsWith, anchorSegments } from "../auto-anchor/src/index";
import { AccordionItem, Accordions } from "../components/accordion/src/index";
import { Collapsible } from "../components/collapsible/src/index";
import { Dialog } from "../components/dialog/src/index";
import { Input } from "../components/input/src/index";
import { Popover } from "../components/popover/src/index";
import { Schema } from "../components/schema/src/index";
import { SelectTabs } from "../components/select-tab/src/index";
import { Select } from "../components/select/src/index";
import { Spinner } from "../components/spinner/src/index";
import { defineI18nApiDocs } from "../i18n/src/index";
import { bundle } from "../schema/bundle/src/index";
import { matchesSchema, typeMatches } from "../schema/match/src/index";
import { sample } from "../schema/sample/src/index";
import { FormatFlags, schemaToString } from "../schema/to-string/src/index";
import { joinURL, resolveServerUrl } from "../utils/url/src/index";
import {
  createCodeUsageGeneratorRegistry,
  dereferenceSchema,
  flattenSchema,
  getSchemaFormFields,
  idToTitle,
  mergeSchema,
  resolveJsonPointer,
  sampleFromSchema,
  validateSchemaValue,
} from "./index";
import type { JsonSchema } from "./index";

const document: JsonSchema = {
  $defs: {
    User: {
      properties: {
        id: {
          description: "Stable identifier",
          format: "uuid",
          type: "string",
        },
        role: { enum: ["admin", "reader"], type: "string" },
      },
      required: ["id"],
      type: "object",
    },
  },
  $ref: "#/$defs/User",
};

describe("API documentation schema utilities", () => {
  it("resolves and dereferences local JSON pointers", () => {
    expect(resolveJsonPointer(document, "#/$defs/User")).toMatchObject({
      type: "object",
    });
    expect(dereferenceSchema(document).properties?.id.format).toBe("uuid");
  });

  it("merges nested composition and exposes interactive form fields", () => {
    const composed: JsonSchema = {
      allOf: [
        {
          properties: { id: { type: "string" } },
          required: ["id"],
          type: "object",
        },
        {
          allOf: [
            {
              properties: {
                profile: {
                  properties: { age: { type: "integer" } },
                  type: "object",
                },
              },
            },
            { required: ["profile"] },
          ],
        },
      ],
    };
    expect(mergeSchema(composed).required).toEqual(["id", "profile"]);
    expect(getSchemaFormFields(composed).map((field) => field.path)).toEqual([
      "id",
      "profile",
      "profile.age",
    ]);
  });

  it("validates nested values and additional properties", () => {
    const schema: JsonSchema = {
      additionalProperties: false,
      properties: { count: { minimum: 2, type: "integer" } },
      required: ["count"],
      type: "object",
    };
    expect(validateSchemaValue({ count: 1, extra: true }, schema)).toEqual([
      expect.objectContaining({ keyword: "minimum", path: "count" }),
      expect.objectContaining({
        keyword: "additionalProperties",
        path: "extra",
      }),
    ]);
  });

  it("creates deterministic examples", () => {
    expect(sampleFromSchema(document)).toEqual({
      id: "00000000-0000-4000-8000-000000000000",
      role: "admin",
    });
  });

  it("flattens schema properties for renderers", () => {
    expect(flattenSchema(document)).toEqual([
      expect.objectContaining({
        name: "id",
        required: true,
        type: "string (uuid)",
      }),
      expect.objectContaining({
        name: "role",
        required: false,
        type: "admin | reader",
      }),
    ]);
  });

  it("provides code generator registries and readable titles", () => {
    const registry = createCodeUsageGeneratorRegistry<
      { id: string },
      undefined
    >();
    registry.add("ts", {
      generate: ({ id }) => `get(${JSON.stringify(id)})`,
      lang: "ts",
    });
    expect(registry.get("ts")?.generate({ id: "a" })).toBe('get("a")');
    expect(idToTitle("create-user_profile")).toBe("Create User Profile");
  });

  it("publishes schema compatibility, anchor, and URL entrypoints", async () => {
    expect(anchorSegments("User", "profile")).toBe("user--profile");
    expect(anchorIdStartsWith("user--profile", "user")).toBe(true);
    expect(useAnchorId(["API", "field"])).toBe("api--field");
    await expect(bundle(JSON.stringify(document))).resolves.toMatchObject({
      type: "object",
    });
    expect(matchesSchema({ type: "integer" }, 2)).toBe(true);
    expect(typeMatches("value", "string")).toBe(true);
    expect(sample({ type: "boolean" })).toBe(false);
    expect(schemaToString({ type: "string" }, FormatFlags.Required)).toBe(
      '"string"'
    );
    expect(joinURL("https://api.example.com/", "/users")).toBe(
      "https://api.example.com/users"
    );
    expect(
      resolveServerUrl("https://{region}.example.com", { region: "eu" })
    ).toBe("https://eu.example.com");
  });

  it("publishes Angular primitives and translations", () => {
    for (const component of [
      Accordions,
      AccordionItem,
      Collapsible,
      Dialog,
      Input,
      Popover,
      Schema,
      Select,
      SelectTabs,
      Spinner,
    ]) {
      expect(component).toBeTypeOf("function");
    }
    expect(
      defineI18nApiDocs({ en: { required: "Must provide" } }).en.required
    ).toBe("Must provide");
  });
});
