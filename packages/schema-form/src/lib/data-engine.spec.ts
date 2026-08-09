import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { SignalFormControl } from "@angular/forms/signals/compat";
import { describe, expect, it, vi } from "vitest";

import {
  arrayStartsWith,
  deepEqual,
  fieldKeyStartsWith,
  objectGet,
  objectSet,
  stringifyFieldKey,
} from "../../lib/utils/src/index";
import {
  injectArray,
  injectNamespace,
  injectObject,
  provideSchemaForm,
} from "./angular";
import { DataEngine } from "./data-engine";
import {
  SchemaForm,
  createSchemaControl,
  createSignalSchemaControl,
} from "./schema-form";
import type { SchemaFormValue } from "./schema-form";

describe("DataEngine", () => {
  it("initializes, updates, deletes, and observes nested fields", () => {
    const engine = new DataEngine();
    const onUpdate = vi.fn();
    engine.listen({ field: ["profile", "name"], onUpdate });

    expect(engine.init(["profile", "name"], "Ada")).toBe("Ada");
    expect(engine.update(["profile", "name"], "Grace")).toBe(true);
    expect(engine.get(["profile", "name"])).toBe("Grace");
    expect(engine.delete(["profile", "name"])).toBe("Grace");
    expect(onUpdate).toHaveBeenCalled();
  });

  it("isolates and resets namespaces", () => {
    const engine = new DataEngine({ root: true });
    const child = engine.namespace(
      "preview",
      { count: 1 },
      {
        reset: ({ engine: namespace }) => namespace.update([], { count: 0 }),
      }
    );
    engine.reset({ root: false });
    expect(child.get(["count"])).toBe(0);
  });

  it("matches STF descendant-listener and swallow semantics", () => {
    const engine = new DataEngine({ profile: { name: "Ada" } });
    const parent = vi.fn();
    const exact = vi.fn();
    const child = vi.fn();
    engine.listen({ field: ["profile"], onUpdate: parent });
    engine.listen({ field: ["profile", "name"], onUpdate: exact });
    engine.listen({ field: ["profile", "name", "first"], onUpdate: child });

    engine.update(["profile", "name"], { first: "Grace" });
    expect(parent).not.toHaveBeenCalled();
    expect(exact).toHaveBeenCalledWith(
      ["profile", "name"],
      expect.objectContaining({ shallow: false, swallow: false })
    );
    expect(child).toHaveBeenCalled();
  });

  it("provides the complete STF path and equality utilities", () => {
    const value = { rows: [{ title: "One" }] };
    expect(objectGet(value, ["rows", 0, "title"])).toBe("One");
    expect(objectSet(value, ["rows", 0, "title"], "Two")).toBe(value);
    expect(value.rows[0].title).toBe("Two");
    expect(deepEqual(value, { rows: [{ title: "Two" }] })).toBe(true);
    expect(stringifyFieldKey(["rows", 0, "title"])).toBe("_rows.n0._title");
    expect(fieldKeyStartsWith("_rows.n0._title", "_rows.n0")).toBe(true);
    expect(arrayStartsWith(["rows", 0, "title"], ["rows", 0])).toBe(true);
  });
});

describe("createSchemaControl", () => {
  it("builds nested Angular controls with schema validators", () => {
    const control = createSchemaControl(
      {
        properties: {
          email: { format: "email", type: "string" },
          tags: { items: { type: "string" }, type: "array" },
        },
        required: ["email"],
        type: "object",
      },
      { email: "invalid", tags: ["docs"] }
    ) as FormGroup;
    expect(control.controls["email"].invalid).toBe(true);
    expect(control.getRawValue()).toEqual({ email: "invalid", tags: ["docs"] });
  });

  it("provides a Signal Forms compatibility tree", () => {
    TestBed.runInInjectionContext(() => {
      const control = createSignalSchemaControl(
        {
          properties: { email: { format: "email", type: "string" } },
          required: ["email"],
          type: "object",
        },
        { email: "invalid" }
      ) as FormGroup;
      expect(control.controls["email"]).toBeInstanceOf(SignalFormControl);
      expect(control.controls["email"].invalid).toBe(true);
    });
  });

  it("uses Signal Forms controls in the schema form component by default", async () => {
    await TestBed.configureTestingModule({
      imports: [SchemaFormTestHost],
    }).compileComponents();
    const fixture = TestBed.createComponent(SchemaFormTestHost);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector(
      "input"
    ) as HTMLInputElement;
    input.value = "ada@example.com";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.value).toEqual({
      email: "ada@example.com",
    });
  });
});

describe("Angular signal adapters", () => {
  it("maps STF array, object, and namespace controllers to Angular injection", () => {
    TestBed.configureTestingModule({
      providers: [provideSchemaForm({ config: {}, rows: [] })],
    });
    TestBed.runInInjectionContext(() => {
      const rows = injectArray(["rows"]);
      expect(rows.insertItem({ title: "One" })).toBe(true);
      expect(rows.items().map(({ index }) => index)).toEqual([0]);
      expect(rows.removeItem(0)).toEqual({ title: "One" });

      const config = injectObject(["config"], {
        fallback: "fallback field",
        patternProperties: { "^x-": "extension field" },
        properties: { title: "title field" },
      });
      expect(config.append("x-mode", "strict")).toBe(true);
      expect(config.properties()).toEqual([
        expect.objectContaining({ key: "title", kind: "fixed" }),
        expect.objectContaining({
          key: "x-mode",
          kind: "pattern",
          pattern: "^x-",
        }),
      ]);
      expect(config.delete("x-mode")).toBe("strict");

      const namespace = injectNamespace({
        initial: { count: 1 },
        namespace: "preview",
      });
      expect(namespace.get(["count"])).toBe(1);
    });
  });
});

import type { FormGroup } from "@angular/forms";

@Component({
  imports: [SchemaForm],
  template: `<ngxdocs-schema-form [schema]="schema" [(value)]="value" />`,
})
class SchemaFormTestHost {
  readonly schema = {
    properties: { email: { format: "email", type: "string" as const } },
    type: "object" as const,
  };
  value: SchemaFormValue = { email: "" };
}
