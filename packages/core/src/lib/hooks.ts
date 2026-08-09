import type { Signal } from "@angular/core";
import { DestroyRef, effect, inject, signal } from "@angular/core";

export function useMediaQuery(
  query: string,
  disabled = false
): Signal<boolean | null> {
  const value = signal<boolean | null>(null);
  if (disabled || typeof matchMedia === "undefined") {
    return value.asReadonly();
  }
  const media = matchMedia(query);
  const update = () => value.set(media.matches);
  update();
  media.addEventListener("change", update);
  inject(DestroyRef).onDestroy(() =>
    media.removeEventListener("change", update)
  );
  return value.asReadonly();
}

export function useOnChange<T>(
  source: Signal<T>,
  listener: (value: T, previous: T | undefined) => void
): void {
  let previous: T | undefined;
  effect(() => {
    const value = source();
    listener(value, previous);
    previous = value;
  });
}
