import "@angular/compiler";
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
  type JsonSchema,
} from "./index";
import { anchorIdStartsWith, anchorSegments } from "../auto-anchor/src/index";
import { useAnchorId } from "../auto-anchor/client/src/index";
import { AccordionItem, Accordions } from "../components/accordion/src/index";
import { Collapsible } from "../components/collapsible/src/index";
import { Dialog } from "../components/dialog/src/index";
import { Input } from "../components/input/src/index";
import { Popover } from "../components/popover/src/index";
import { Schema } from "../components/schema/src/index";
import { Select } from "../components/select/src/index";
import { SelectTabs } from "../components/select-tab/src/index";
import { Spinner } from "../components/spinner/src/index";
import { defineI18nApiDocs } from "../i18n/src/index";
import { bundle } from "../schema/bundle/src/index";
import { matchesSchema, typeMatches } from "../schema/match/src/index";
import { sample } from "../schema/sample/src/index";
import { FormatFlags, schemaToString } from "../schema/to-string/src/index";
import { joinURL, resolveServerUrl } from "../utils/url/src/index";

const document: JsonSchema = {
  $defs: {
    User: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string", format: "uuid", description: "Stable identifier" },
        role: { type: "string", enum: ["admin", "reader"] },
      },
    },
  },
  $ref: "#/$defs/User",
};

describe("API documentation schema utilities", () => {
  it("resolves and dereferences local JSON pointers", () => {
    expect(resolveJsonPointer(document, "#/$defs/User")).toMatchObject({ type: "object" });
    expect(dereferenceSchema(document).properties?.id.format).toBe("uuid");
  });

  it("merges nested composition and exposes interactive form fields", () => {
    const composed: JsonSchema = {
      allOf: [
        { type: "object", required: ["id"], properties: { id: { type: "string" } } },
        {
          allOf: [
            {
              properties: { profile: { type: "object", properties: { age: { type: "integer" } } } },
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
      type: "object",
      required: ["count"],
      additionalProperties: false,
      properties: { count: { type: "integer", minimum: 2 } },
    };
    expect(validateSchemaValue({ count: 1, extra: true }, schema)).toEqual([
      expect.objectContaining({ path: "count", keyword: "minimum" }),
      expect.objectContaining({ path: "extra", keyword: "additionalProperties" }),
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
      expect.objectContaining({ name: "id", required: true, type: "string (uuid)" }),
      expect.objectContaining({ name: "role", required: false, type: "admin | reader" }),
    ]);
  });

  it("provides code generator registries and readable titles", () => {
    const registry = createCodeUsageGeneratorRegistry<{ id: string }, undefined>();
    registry.add("ts", { lang: "ts", generate: ({ id }) => `get(${JSON.stringify(id)})` });
    expect(registry.get("ts")?.generate({ id: "a" }, undefined)).toBe('get("a")');
    expect(idToTitle("create-user_profile")).toBe("Create User Profile");
  });

  it("publishes schema compatibility, anchor, and URL entrypoints", async () => {
    expect(anchorSegments("User", "profile")).toBe("user--profile");
    expect(anchorIdStartsWith("user--profile", "user")).toBe(true);
    expect(useAnchorId(["API", "field"])).toBe("api--field");
    await expect(bundle(JSON.stringify(document))).resolves.toMatchObject({ type: "object" });
    expect(matchesSchema({ type: "integer" }, 2)).toBe(true);
    expect(typeMatches("value", "string")).toBe(true);
    expect(sample({ type: "boolean" })).toBe(false);
    expect(schemaToString({ type: "string" }, FormatFlags.Required)).toBe('"string"');
    expect(joinURL("https://api.example.com/", "/users")).toBe("https://api.example.com/users");
    expect(resolveServerUrl("https://{region}.example.com", { region: "eu" })).toBe(
      "https://eu.example.com",
    );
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
    expect(defineI18nApiDocs({ en: { required: "Must provide" } }).en.required).toBe(
      "Must provide",
    );
  });
});
