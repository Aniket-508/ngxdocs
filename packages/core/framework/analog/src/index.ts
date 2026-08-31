import { inject, makeEnvironmentProviders } from "@angular/core";
import type { EnvironmentProviders } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import {
  type DocsFramework,
  type DocsRouter,
  NGX_DOCS_FRAMEWORK,
} from "ngxdocs-core";

export interface AnalogDocsFrameworkOptions {
  readonly imageLoader?: (src: string) => string;
}

function routeParams(route: ActivatedRoute): Readonly<Record<string, string>> {
  const params: Record<string, string> = {};
  let current: ActivatedRoute | null = route.root;
  while (current) {
    Object.assign(params, current.snapshot.params);
    current = current.firstChild;
  }
  return params;
}

export function createAnalogRouter(
  router: Router,
  route: ActivatedRoute
): DocsRouter {
  return {
    navigate: (url) => router.navigateByUrl(url),
    params: () => routeParams(route),
    pathname: () => router.url.split(/[?#]/, 1)[0] || "/",
  };
}

export function createAnalogFramework(
  router: Router,
  route: ActivatedRoute,
  options: AnalogDocsFrameworkOptions = {}
): DocsFramework {
  return {
    imageLoader: options.imageLoader,
    name: "analog",
    router: createAnalogRouter(router, route),
  };
}

/** Provide the Ngxdocs routing bridge for an Analog or Angular application. */
export function provideAnalogDocsFramework(
  options: AnalogDocsFrameworkOptions = {}
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NGX_DOCS_FRAMEWORK,
      useFactory: () =>
        createAnalogFramework(inject(Router), inject(ActivatedRoute), options),
    },
  ]);
}
