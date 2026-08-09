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
