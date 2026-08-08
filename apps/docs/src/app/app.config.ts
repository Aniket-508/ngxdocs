import { provideHttpClient, withFetch, withInterceptors } from "@angular/common/http";
import { type ApplicationConfig, inject, provideAppInitializer } from "@angular/core";
import { provideClientHydration, withEventReplay } from "@angular/platform-browser";
import { provideFileRouter, requestContextInterceptor } from "@analogjs/router";
import { provideContent, withMarkdownRenderer } from "@analogjs/content";
import { provideAnalogDocs } from "@ngxdocs/content";
import { provideNgxDocs } from "ngxdocs-core";
import { withInMemoryScrolling, withRouterConfig } from "@angular/router";
import { ScrollRestorer } from "./scroll";
import { getSidebar } from "./sidebar";

export const appConfig: ApplicationConfig = {
  providers: [
    provideFileRouter(
      withRouterConfig({ paramsInheritanceStrategy: "always" }),
      // Emit Scroll events so ScrollRestorer can defer the actual scroll
      // until our async markdown content has loaded.
      withInMemoryScrolling({
        anchorScrolling: "enabled",
        scrollPositionRestoration: "disabled",
      }),
    ),
    provideHttpClient(withFetch(), withInterceptors([requestContextInterceptor])),
    provideClientHydration(withEventReplay()),
    provideContent(withMarkdownRenderer()),
    provideAnalogDocs(),
    provideNgxDocs(() => ({
      brand: {
        name: "ngxdocs",
        logoSrc: "/img/logos/ngxdocs-logo.svg",
        logoAlt: "ngxdocs",
      },
      sidebar: getSidebar(),
      search: {
        type: "local",
        placeholder: $localize`:@@search.placeholder:Search documentation…`,
        maxResults: 8,
      },
      headerNav: [
        {
          label: $localize`:@@nav.docs:Docs`,
          routerLink: "/docs/introduction",
        },
        {
          label: $localize`:@@nav.components:Components`,
          routerLink: "/docs/components/overview",
        },
        { label: "GitHub", href: "https://github.com/tarkaworks/ngxdocs" },
      ],
      footer: {
        brand: {
          logoSrc: "/img/logos/ngxdocs-logo.svg",
          logoAlt: "ngxdocs logo",
          copyright: `© ${new Date().getFullYear()} ngxdocs`,
          tagline: $localize`:@@footer.license:Released under the MIT License`,
        },
        columns: [
          {
            title: $localize`:@@footer.documentation:Documentation`,
            items: [
              {
                label: $localize`:@@sidebar.introduction:Introduction`,
                routerLink: "/docs/introduction",
              },
              {
                label: $localize`:@@sidebar.getting-started:Getting Started`,
                routerLink: "/docs/getting-started",
              },
              { label: "llms.txt", href: "/llms.txt" },
              {
                label: "llms-full.txt",
                href: "/llms-full.txt",
              },
            ],
          },
          {
            title: $localize`:@@footer.framework:Framework`,
            items: [
              {
                label: $localize`:@@sidebar.source-api:Source API`,
                routerLink: "/docs/core-concepts/source-api",
              },
              {
                label: $localize`:@@sidebar.page-tree:Page tree`,
                routerLink: "/docs/core-concepts/page-tree",
              },
              {
                label: $localize`:@@nav.components:Components`,
                routerLink: "/docs/components/overview",
              },
            ],
          },
          {
            title: $localize`:@@footer.more:More`,
            items: [
              {
                label: "GitHub",
                href: "https://github.com/tarkaworks/ngxdocs",
              },
              { label: "Analog", href: "https://analogjs.org" },
              { label: "Angular", href: "https://angular.dev" },
            ],
          },
        ],
      },
    })),
    provideAppInitializer(() => inject(ScrollRestorer).start()),
  ],
};
