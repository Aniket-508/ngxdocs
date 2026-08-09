import type { EnvironmentProviders } from "@angular/core";
import {
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from "@angular/core";

export interface DocsRouter {
  navigate(url: string): void | Promise<boolean>;
  readonly pathname: () => string;
  readonly params?: () => Readonly<Record<string, string>>;
}

export interface DocsFramework {
  readonly name: "analog" | "angular" | string;
  readonly router: DocsRouter;
  readonly imageLoader?: (src: string) => string;
}

export const NGX_DOCS_FRAMEWORK = new InjectionToken<DocsFramework>(
  "NGX_DOCS_FRAMEWORK"
);

export function provideDocsFramework(
  framework: DocsFramework
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: NGX_DOCS_FRAMEWORK, useValue: framework },
  ]);
}

export function injectDocsFramework(): DocsFramework {
  return inject(NGX_DOCS_FRAMEWORK);
}

export function usePathname(): string {
  return injectDocsFramework().router.pathname();
}

export function useRouter(): DocsRouter {
  return injectDocsFramework().router;
}

export function useParams(): Readonly<Record<string, string>> {
  return injectDocsFramework().router.params?.() ?? {};
}

export function updateHref(
  href: string,
  params: Record<string, string | readonly string[]>
): string {
  return href.replaceAll(
    /\[\.\.\.(\w+)\]|\[(\w+)\]|:(\w+)/g,
    (_match, catchAll, bracket, colon) => {
      const value = params[catchAll || bracket || colon];
      return Array.isArray(value)
        ? value.map(encodeURIComponent).join("/")
        : encodeURIComponent(String(value ?? ""));
    }
  );
}

export function resolveDynamicLink(
  href: string,
  params: Record<string, string | readonly string[]> = {}
): { href: string; external: boolean } {
  const resolved = updateHref(href, params);
  return {
    external: /^(?:https?:|mailto:|tel:)/.test(resolved),
    href: resolved,
  };
}

/** Framework-specific paths intentionally converge on the Analog/Angular adapter. */
export function createFrameworkAdapter(
  name: DocsFramework["name"],
  router: DocsRouter
): DocsFramework {
  return { name, router };
}
