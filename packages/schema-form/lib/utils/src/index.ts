export type FieldKey = readonly (string | number)[];

export function objectGet(object: unknown, key: FieldKey): unknown | undefined {
  let current = object;
  for (const property of key) {
    if (isPlainObject(current) && property in current) {
      current = current[property];
    } else if (typeof property === "number" && Array.isArray(current)) {
      current = current[property];
    } else {
      return undefined;
    }
  }
  return current;
}

export function objectSet(
  object: unknown,
  field: FieldKey,
  value: unknown
): unknown {
  if (field.length === 0) {
    return value;
  }
  const parent = objectGet(object, field.slice(0, -1));
  const key = field[field.length - 1];
  if (key === undefined) {
    throw new TypeError("missing field key");
  }
  if (isPlainObject(parent)) {
    parent[key] = value;
  } else if (typeof key === "number" && Array.isArray(parent)) {
    parent[key] = value;
  } else {
    throw new TypeError("missing parent object");
  }
  return object;
}

export function deepEqual(left: unknown, right: unknown): boolean {
  if (left === right) {
    return true;
  }
  if (left == null || right == null) {
    return false;
  }
  if (typeof left !== "object" || typeof right !== "object") {
    return false;
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      left.length === right.length &&
      left.every((item, index) => deepEqual(item, right[index]))
    );
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    return false;
  }
  if (!isPlainObject(left) || !isPlainObject(right)) {
    return false;
  }
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every((key) => key in right && deepEqual(left[key], right[key]))
  );
}

export function stringifyFieldKey(fieldKey: FieldKey): string {
  return fieldKey
    .map((value) => (typeof value === "string" ? `_${value}` : `n${value}`))
    .join(".");
}

export function fieldKeyStartsWith(value: string, prefix: string): boolean {
  return (
    prefix.length === 0 || value === prefix || value.startsWith(`${prefix}.`)
  );
}

export function arrayStartsWith(value: FieldKey, prefix: FieldKey): boolean {
  if (prefix.length === 0) {
    return true;
  }
  if (value.length < prefix.length) {
    return false;
  }
  return prefix.every((part, index) => value[index] === part);
}

export function isPlainObject(
  value: unknown
): value is Record<string | number, unknown> {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return (
    prototype === null ||
    prototype === Object.prototype ||
    Object.getPrototypeOf(prototype) === null
  );
}
