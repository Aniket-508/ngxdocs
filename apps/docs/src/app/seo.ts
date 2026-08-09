import { injectContentFilesMap } from "@analogjs/content";
import { DOCUMENT, Injectable, inject } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { flattenSidebar } from "ngxdocs-core/page-tree";

import { SUPPORTED_LOCALES } from "./locale";
import { getSidebar } from "./sidebar";

const SITE_URL = "https://ngxdocs.dev";

/**
 * Per-route SEO helper. Inject once in the page component's
 * constructor, then call `apply()` from an effect or wherever the
 * loaded doc attributes become available.
 */
@Injectable({ providedIn: "root" })
export class DocSeo {
  private readonly meta = inject(Meta);
  private readonly titleSvc = inject(Title);
  private readonly doc = inject(DOCUMENT);
  private readonly filesMap = injectContentFilesMap();

  apply(
    slug: string,
    attrs: { title?: string; description?: string },
    locale: string | null,
    content?: string
  ): void {
    const fileSlug = slug || "index";
    const routePath = slug ? `/docs/${slug}` : "/docs";
    const title =
      attrs.title ??
      flattenSidebar(getSidebar(), locale).find((e) => e.id === slug)?.label ??
      firstHeadingOf(content);
    const pageTitle = title ? `${title} | ngxdocs` : "ngxdocs";
    this.titleSvc.setTitle(pageTitle);

    if (attrs.description) {
      this.meta.updateTag({ content: attrs.description, name: "description" });
      this.meta.updateTag({
        content: attrs.description,
        property: "og:description",
      });
    }
    this.meta.updateTag({ content: pageTitle, property: "og:title" });

    const { head } = this.doc;
    head
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .forEach((el) => el.remove());

    const filePaths = new Set(Object.keys(this.filesMap));
    const enKey = `/src/content/${fileSlug}.md`;
    if (filePaths.has(enKey)) {
      this.appendAlternate("en", `${SITE_URL}${routePath}`);
      this.appendAlternate("x-default", `${SITE_URL}${routePath}`);
    }
    for (const loc of SUPPORTED_LOCALES) {
      if (filePaths.has(`/src/content/${loc}/${fileSlug}.md`)) {
        this.appendAlternate(loc, `${SITE_URL}/${loc}${routePath}`);
      }
    }

    const canonicalHref = locale
      ? `${SITE_URL}/${locale}${routePath}`
      : `${SITE_URL}${routePath}`;
    let canonical = head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    if (!canonical) {
      canonical = this.doc.createElement("link");
      canonical.rel = "canonical";
      head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    this.meta.updateTag({ content: canonicalHref, property: "og:url" });
  }

  private appendAlternate(hreflang: string, href: string): void {
    const link = this.doc.createElement("link");
    link.rel = "alternate";
    link.setAttribute("hreflang", hreflang);
    link.href = href;
    this.doc.head.appendChild(link);
  }
}

function firstHeadingOf(content: string | undefined): string | undefined {
  if (!content) {
    return undefined;
  }
  const m = /^#\s+(.+)$/m.exec(content);
  return m?.[1].trim();
}
