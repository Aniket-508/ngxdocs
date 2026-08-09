export type FieldKey = readonly (string | number)[];
export type DefaultValue<T = unknown> = T | (() => T);

export interface DataEngineEventContext {
  custom?: Record<string, unknown>;
}

export interface DataEngineUpdateContext extends DataEngineEventContext {
  /** True when the mutation cannot alter any descendant field values. */
  shallow: boolean;
  /** Fumadocs/STF-compatible spelling for `shallow`. */
  swallow: boolean;
}

export interface DataEngineListener {
  field?: FieldKey;
  onInit?: (field: FieldKey, context: DataEngineEventContext) => void;
  onUpdate?: (field: FieldKey, context: DataEngineUpdateContext) => void;
  onDelete?: (field: FieldKey, context: DataEngineEventContext) => void;
}

export interface NamespaceConfig {
  reset?: (context: { engine: DataEngine }) => void;
}

export function getDefaultValue<T>(value: DefaultValue<T>): T {
  return typeof value === "function" ? (value as () => T)() : value;
}

function startsWith(field: FieldKey, parent: FieldKey): boolean {
  return (
    parent.length <= field.length &&
    parent.every((part, index) => field[index] === part)
  );
}

function stringifyFieldKey(field: FieldKey): string {
  return field
    .map((value) => (typeof value === "string" ? `_${value}` : `n${value}`))
    .join(".");
}

function updateContext(
  shallow: boolean,
  context: Partial<DataEngineUpdateContext> = {}
): DataEngineUpdateContext {
  const value = context.shallow ?? context.swallow ?? shallow;
  return { ...context, shallow: value, swallow: value };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

class ListenerManager {
  private readonly global = new Set<DataEngineListener>();
  private readonly fields = new Map<string, Set<DataEngineListener>>();

  add(listener: DataEngineListener): () => void {
    if (listener.field) {
      const key = stringifyFieldKey(listener.field);
      const listeners = this.fields.get(key) ?? new Set<DataEngineListener>();
      listeners.add(listener);
      this.fields.set(key, listeners);
    } else {
      this.global.add(listener);
    }
    return () => this.remove(listener);
  }

  remove(listener: DataEngineListener): void {
    if (listener.field) {
      this.fields.get(stringifyFieldKey(listener.field))?.delete(listener);
    } else {
      this.global.delete(listener);
    }
  }

  init(field: FieldKey, context: DataEngineEventContext): void {
    for (const listener of this.global) {
      listener.onInit?.(field, context);
    }
    for (const listener of this.fields.get(stringifyFieldKey(field)) ?? []) {
      listener.onInit?.(field, context);
    }
  }

  update(field: FieldKey, context: DataEngineUpdateContext): void {
    for (const listener of this.global) {
      listener.onUpdate?.(field, context);
    }
    for (const listeners of this.fields.values()) {
      for (const listener of listeners) {
        if (!listener.field) {
          continue;
        }
        const affected = context.swallow
          ? stringifyFieldKey(listener.field) === stringifyFieldKey(field)
          : startsWith(listener.field, field);
        if (affected) {
          listener.onUpdate?.(field, context);
        }
      }
    }
  }

  delete(field: FieldKey, context: DataEngineEventContext): void {
    for (const listener of this.global) {
      listener.onDelete?.(field, context);
    }
    for (const listeners of this.fields.values()) {
      for (const listener of listeners) {
        if (listener.field && startsWith(listener.field, field)) {
          listener.onDelete?.(field, context);
        }
      }
    }
  }
}

export class DataEngine {
  private data: Record<string, unknown> | unknown[];
  private readonly listeners = new ListenerManager();
  readonly namespaces = new Map<
    string,
    { engine: DataEngine } & NamespaceConfig
  >();

  constructor(
    defaultValues: DefaultValue<Record<string, unknown> | unknown[]> = {}
  ) {
    this.data = getDefaultValue(defaultValues);
  }

  listen(listener: DataEngineListener): () => void {
    return this.listeners.add(listener);
  }

  unlisten(listener: DataEngineListener): void {
    this.listeners.remove(listener);
  }

  getData(): Record<string, unknown> | unknown[] {
    return this.data;
  }

  get(field: FieldKey): unknown {
    let current: unknown = this.data;
    for (const part of field) {
      if (
        (!isRecord(current) && !Array.isArray(current)) ||
        !(part in current)
      ) {
        return undefined;
      }
      current = current[part as never];
    }
    return current;
  }

  init(
    field: FieldKey,
    defaultValue: DefaultValue = undefined,
    context: DataEngineEventContext = {}
  ): unknown {
    const existing = this.get(field);
    if (existing !== undefined || field.length === 0) {
      return existing ?? this.data;
    }

    let current: Record<string, unknown> | unknown[] = this.data;
    const initialized: (string | number)[][] = [];
    for (let index = 0; index < field.length; index += 1) {
      const key = field[index];
      const last = index === field.length - 1;
      const value = current[key as never] as unknown;
      if (last) {
        const next = getDefaultValue(defaultValue);
        current[key as never] = next as never;
        initialized.push([...field]);
        for (const initializedField of initialized) {
          this.listeners.init(initializedField, context);
        }
        this.listeners.update(field.slice(0, -1), updateContext(true, context));
        return next;
      }
      if (isRecord(value) || Array.isArray(value)) {
        current = value;
        continue;
      }
      const nextKey = field[index + 1];
      const container: Record<string, unknown> | unknown[] =
        typeof nextKey === "number" ? [] : {};
      current[key as never] = container as never;
      current = container;
      initialized.push(field.slice(0, index + 1));
    }
    return undefined;
  }

  update(
    field: FieldKey,
    value: unknown,
    context: Partial<DataEngineUpdateContext> = {}
  ): boolean {
    if (field.length === 0) {
      if (!isRecord(value) && !Array.isArray(value)) {
        return false;
      }
      this.data = value;
      this.listeners.update([], updateContext(false, context));
      return true;
    }
    const parent = this.get(field.slice(0, -1));
    if (!isRecord(parent) && !Array.isArray(parent)) {
      return false;
    }
    parent[field.at(-1) as never] = value as never;
    this.listeners.update(field, updateContext(false, context));
    return true;
  }

  delete(field: FieldKey, context: DataEngineEventContext = {}): unknown {
    if (field.length === 0) {
      return undefined;
    }
    const parentField = field.slice(0, -1);
    const parent = this.get(parentField);
    const key = field.at(-1);
    if (typeof key === "number" && Array.isArray(parent)) {
      const deleted = parent.splice(key, 1);
      if (deleted.length === 0) {
        return undefined;
      }
      this.listeners.delete(field, context);
      this.listeners.update(
        parentField,
        updateContext(key === parent.length, context)
      );
      return deleted[0];
    }
    if (typeof key === "string" && isRecord(parent) && key in parent) {
      const deleted = parent[key];
      delete parent[key];
      this.listeners.delete(field, context);
      this.listeners.update(parentField, updateContext(true, context));
      return deleted;
    }
    return undefined;
  }

  namespace(
    name: string,
    initialValue: DefaultValue<Record<string, unknown> | unknown[]> = {},
    config: NamespaceConfig = {}
  ): DataEngine {
    const existing = this.namespaces.get(name);
    if (existing) {
      Object.assign(existing, config);
      return existing.engine;
    }
    const child = { engine: new DataEngine(initialValue), ...config };
    this.namespaces.set(name, child);
    return child.engine;
  }

  reset(data: Record<string, unknown> | unknown[]): void {
    this.update([], data);
    for (const namespace of this.namespaces.values()) {
      namespace.reset?.({ engine: namespace.engine });
    }
  }
}
