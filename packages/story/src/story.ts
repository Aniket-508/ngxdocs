import { CommonModule, NgComponentOutlet } from "@angular/common";
import type { Type } from "@angular/core";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
} from "@angular/core";
import { SchemaForm } from "@ngxdocs/schema-form";
import type { SchemaFormSchema, SchemaFormValue } from "@ngxdocs/schema-form";

import { sampleTypeNode } from "./type-tree";
import type { TypeNode } from "./type-tree";

export function typeNodeToSchema(node: TypeNode): SchemaFormSchema {
  switch (node.type) {
    case "object": {
      return {
        properties: Object.fromEntries(
          node.properties.map((property) => [
            property.name,
            typeNodeToSchema(property.type),
          ])
        ),
        required: node.properties
          .filter((property) => property.required)
          .map((property) => property.name),
        title: node.displayName,
        type: "object",
      };
    }
    case "array": {
      return { items: typeNodeToSchema(node.elementType), type: "array" };
    }
    case "enum": {
      return {
        enum: node.members
          .map((member) => member.value)
          .filter((value): value is string | number | boolean =>
            ["string", "number", "boolean"].includes(typeof value)
          ),
        type: "string",
      };
    }
    case "literal": {
      return {
        enum:
          typeof node.value === "bigint" ? [String(node.value)] : [node.value],
        type:
          typeof node.value === "boolean"
            ? "boolean"
            : (typeof node.value === "number"
              ? "number"
              : "string"),
      };
    }
    case "boolean": {
      return { type: "boolean" };
    }
    case "number":
    case "bigint": {
      return { type: "number" };
    }
    case "date": {
      return { format: "date", type: "string" };
    }
    case "union": {
      return typeNodeToSchema(node.types[0] ?? { type: "unknown" });
    }
    case "intersection": {
      return typeNodeToSchema(node.intersection);
    }
    case "string":
    case "null":
    case "undefined":
    case "unknown":
    case "never": {
      return { type: "string" };
    }
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngxdocs-story" },
  imports: [CommonModule, NgComponentOutlet, SchemaForm],
  selector: "ngxdocs-story",
  styles: `
    :host {
      display: grid;
      gap: 1rem;
    }
    .preview {
      min-height: 8rem;
      display: grid;
      place-items: center;
      border: 1px solid var(--border, #d4d4d8);
      border-radius: 0.75rem;
      padding: 1.5rem;
      background: var(--bg-subtle, #fafafa);
    }
  `,
  template: `
    <section class="preview" [attr.aria-label]="title()">
      <ng-container *ngComponentOutlet="component(); inputs: args()" />
    </section>
    <ngxdocs-schema-form
      [schema]="schema()"
      [value]="args()"
      (valueChange)="args.set(asArgs($event))"
      [showSubmit]="false"
    />
  `,
})
export class Story {
  readonly title = input("Component preview");
  readonly component = input.required<Type<unknown>>();
  readonly controls = input.required<TypeNode>();
  readonly args = model<Record<string, unknown>>({});
  readonly schema = computed(() => typeNodeToSchema(this.controls()));

  asArgs(value: SchemaFormValue): Record<string, unknown> {
    return Array.isArray(value) ? { value } : value;
  }
}

export interface DefineStoryOptions {
  component: Type<unknown>;
  controls: TypeNode;
  initial?: Record<string, unknown>;
  title?: string;
}

export function defineStory(
  options: DefineStoryOptions
): DefineStoryOptions & { initial: Record<string, unknown> } {
  const sample = sampleTypeNode(options.controls);
  return {
    ...options,
    initial:
      options.initial ??
      (typeof sample === "object" && sample !== null
        ? (sample as Record<string, unknown>)
        : {}),
  };
}

export interface Cache {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
}

export function createFileSystemCache(
  directory = ".ngxdocs/story-cache"
): Cache {
  const pathFor = async (key: string): Promise<string> => {
    const { createHash } = await import("node:crypto");
    const { resolve } = await import("node:path");
    return resolve(
      directory,
      `${createHash("sha256").update(key).digest("hex")}.json`
    );
  };
  return {
    async get<T>(key: string): Promise<T | undefined> {
      try {
        const { readFile } = await import("node:fs/promises");
        return JSON.parse(await readFile(await pathFor(key), "utf8")) as T;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return undefined;
        }
        throw error;
      }
    },
    async set<T>(key: string, value: T): Promise<void> {
      const { mkdir, writeFile } = await import("node:fs/promises");
      const { dirname } = await import("node:path");
      const path = await pathFor(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, JSON.stringify(value), "utf8");
    },
  };
}

export interface StoryFactoryOptions {
  cache?: Cache | false;
  tsc?: { tsconfigPath?: string };
}

export interface StoryFactory {
  defineStory(
    urlOrPath: URL | string,
    options: DefineStoryOptions
  ): ReturnType<typeof defineStory> & { source: string };
}

export function defineStoryFactory(
  _options: StoryFactoryOptions = {}
): StoryFactory {
  return {
    defineStory(urlOrPath, options) {
      return {
        ...defineStory(options),
        source: urlOrPath instanceof URL ? urlOrPath.href : urlOrPath,
      };
    },
  };
}
