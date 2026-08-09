import "@analogjs/vitest-angular/setup-zone";
import "@angular/compiler";

import { getTestBed } from "@angular/core/testing";
import { BrowserTestingModule, platformBrowserTesting } from "@angular/platform-browser/testing";

const testEnvironmentKey = Symbol.for("ngxdocs.angular-test-environment");

if (!Reflect.get(globalThis, testEnvironmentKey)) {
  getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  Reflect.set(globalThis, testEnvironmentKey, true);
}

afterEach(() => {
  getTestBed().resetTestingModule();
});

if (!("IntersectionObserver" in globalThis)) {
  class IntersectionObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
    IntersectionObserverStub;
}

if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
