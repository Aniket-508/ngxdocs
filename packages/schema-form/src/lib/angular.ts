import type { Provider, Signal } from "@angular/core";
import {
  DestroyRef,
  InjectionToken,
  computed,
  inject,
  signal,
} from "@angular/core";

import { DataEngine, getDefaultValue } from "./data-engine";
import type { DataEngineListener, DefaultValue, FieldKey } from "./data-engine";

export const SCHEMA_FORM_ENGINE = new InjectionToken<DataEngine>(
  "SCHEMA_FORM_ENGINE"
);

export function provideSchemaForm(
  defaultValues: DefaultValue<Record<string, unknown> | unknown[]> = {}
): Provider {
  return {
    provide: SCHEMA_FORM_ENGINE,
    useFactory: () => new DataEngine(defaultValues),
  };
}

export function injectSchemaForm(): DataEngine {
  return inject(SCHEMA_FORM_ENGINE);
}

export interface InjectedField<T> {
  value: Signal<T>;
  set(value: T): boolean;
  update(updater: (value: T) => T): boolean;
}

export function injectField<T>(
  field: FieldKey,
  options: { engine?: DataEngine; defaultValue?: DefaultValue<T> } = {}
): InjectedField<T> {
  const engine = options.engine ?? injectSchemaForm();
  const destroyRef = inject(DestroyRef);
  const initial =
    options.defaultValue === undefined
      ? (engine.get(field) as T)
      : (engine.init(field, options.defaultValue) as T);
  const value = signal(initial, { equal: () => false });
  const stop = engine.listen({
    field,
    onDelete: () => value.set(undefined as T),
    onInit: () => value.set(engine.get(field) as T),
    onUpdate: () => value.set(engine.get(field) as T),
  });
  destroyRef.onDestroy(stop);

  return {
    set: (next) => engine.update(field, next),
    update: (updater) => engine.update(field, updater(value())),
    value: value.asReadonly(),
  };
}

export function injectListener(
  listener: DataEngineListener & { engine?: DataEngine }
): () => void {
  const engine = listener.engine ?? injectSchemaForm();
  const destroyRef = inject(DestroyRef);
  const stop = engine.listen(listener);
  destroyRef.onDestroy(stop);
  return stop;
}

export interface InjectedArrayItem {
  field: FieldKey;
  index: number;
}

export function injectArray(
  field: FieldKey,
  options: { engine?: DataEngine; defaultValue?: DefaultValue<unknown[]> } = {}
) {
  const engine = options.engine ?? injectSchemaForm();
  const state = injectField<unknown[]>(field, {
    defaultValue: options.defaultValue ?? [],
    engine,
  });
  const items = computed<InjectedArrayItem[]>(() =>
    (Array.isArray(state.value()) ? state.value() : []).map((_item, index) => ({
      field: [...field, index],
      index,
    }))
  );
  return {
    insertItem(value?: unknown) {
      const current = engine.get(field);
      return engine.update(field, [
        ...(Array.isArray(current) ? current : []),
        value,
      ]);
    },
    items,
    removeItem(index: number) {
      const current = engine.get(field);
      if (!Array.isArray(current) || index < 0 || index >= current.length) {
        return undefined;
      }
      const next = [...current];
      const [removed] = next.splice(index, 1);
      engine.update(field, next);
      return removed;
    },
  };
}

export type InjectedProperty<T> =
  | { kind: "fixed" | "fallback"; field: FieldKey; key: string; info: T }
  | { kind: "pattern"; field: FieldKey; key: string; pattern: string; info: T };

export function injectObject<T>(
  field: FieldKey,
  options: {
    engine?: DataEngine;
    defaultValue?: DefaultValue<Record<string, unknown>>;
    lazy?: boolean;
    properties: Record<string, T>;
    patternProperties?: Record<string, T>;
    fallback?: T;
  }
) {
  const engine = options.engine ?? injectSchemaForm();
  const state = injectField<Record<string, unknown>>(field, {
    defaultValue: options.defaultValue ?? {},
    engine,
  });
  const properties = computed<InjectedProperty<T>[]>(() => {
    const current = state.value();
    const keys = new Set(
      current && typeof current === "object" && !Array.isArray(current)
        ? Object.keys(current)
        : []
    );
    const output: InjectedProperty<T>[] = [];
    for (const [key, info] of Object.entries(options.properties)) {
      if (options.lazy && !keys.has(key)) {
        continue;
      }
      keys.delete(key);
      output.push({ field: [...field, key], info, key, kind: "fixed" });
    }
    for (const [pattern, info] of Object.entries(
      options.patternProperties ?? {}
    )) {
      const matcher = new RegExp(pattern);
      for (const key of keys) {
        if (!matcher.test(key)) {
          continue;
        }
        keys.delete(key);
        output.push({
          field: [...field, key],
          info,
          key,
          kind: "pattern",
          pattern,
        });
      }
    }
    if (options.fallback !== undefined) {
      for (const key of keys) {
        output.push({
          field: [...field, key],
          info: options.fallback,
          key,
          kind: "fallback",
        });
      }
    }
    return output;
  });
  return {
    append(name: string, value?: unknown) {
      const key = name.trim();
      if (!key) {
        return false;
      }
      const current = engine.get(field);
      const object =
        current && typeof current === "object" && !Array.isArray(current)
          ? current
          : {};
      return engine.update(field, { ...object, [key]: value });
    },
    delete(name: string) {
      const current = engine.get(field);
      if (
        !current ||
        typeof current !== "object" ||
        Array.isArray(current) ||
        !(name in current)
      ) {
        return undefined;
      }
      const next: Record<string, unknown> = { ...current };
      const removed = next[name];
      delete next[name];
      engine.update(field, next);
      return removed;
    },
    properties,
  };
}

export function injectNamespace(options: {
  namespace: string;
  initial?: DefaultValue<Record<string, unknown> | unknown[]>;
  engine?: DataEngine;
}): DataEngine {
  const engine = options.engine ?? injectSchemaForm();
  return engine.namespace(options.namespace, options.initial, {
    reset: ({ engine: namespace }) =>
      namespace.update([], getDefaultValue(options.initial ?? {})),
  });
}
