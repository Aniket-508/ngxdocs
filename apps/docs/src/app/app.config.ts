import { provideContent, withMarkdownRenderer } from "@analogjs/content";
import { provideFileRouter, requestContextInterceptor } from "@analogjs/router";
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from "@angular/common/http";
import { inject, provideAppInitializer } from "@angular/core";
import type { ApplicationConfig } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";
import { withInMemoryScrolling, withRouterConfig } from "@angular/router";
import { provideAnalogDocs } from "@ngxdocs/content";
import { provideNgxDocs } from "ngxdocs-core";
import { provideAnalogDocsFramework } from "ngxdocs-core/framework/analog";

import { ScrollRestorer } from "./scroll";
import { getSidebar } from "./sidebar";

export const appConfig: ApplicationConfig = {
  providers: [
    provideFileRouter(
      withRouterConfig({ paramsInheritanceStrategy: "always" }),
      // Emit Scroll events so ScrollRestorer can defer the actual scroll
      // Until our async markdown content has loaded.
      withInMemoryScrolling({
        anchorScrolling: "enabled",
        scrollPositionRestoration: "disabled",
      })
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([requestContextInterceptor])
    ),
    provideClientHydration(),
    provideContent(withMarkdownRenderer()),
    provideAnalogDocs(),
    provideAnalogDocsFramework(),
    provideNgxDocs(() => ({
      ai: {
        manifestUrl: "/agent-readability.json",
        mcpUrl: "/docs/integrations/llms",
        webMcp: true,
      },
      analytics: false,
      brand: {
        logoAlt: "Ngxdocs",
        logoSrc: "/img/logos/ngxdocs-logo.svg",
        name: "Ngxdocs",
      },
      feedback: { enabled: true },
      fonts: {
        mono: [
          "JetBrains Mono Variable",
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
        sans: [
          "Geist Variable",
          "Geist",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      frontmatter: {
        extend: (attributes) => ({ audience: "all", ...attributes }),
      },
      headerNav: [
        {
          label: $localize`:@@nav.docs:Docs`,
          routerLink: "/docs",
        },
        { href: "https://github.com/tarkaworks/ngxdocs", label: "GitHub" },
      ],
      search: {
        maxResults: 8,
        placeholder: $localize`:@@search.placeholder:Search documentation…`,
        type: "local",
      },
      sidebar: getSidebar(),
    })),
    provideAppInitializer(() => inject(ScrollRestorer).start()),
  ],
};
