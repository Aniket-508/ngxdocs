import { injectContentFilesMap } from "@analogjs/content";
import { DOCUMENT, Injectable, inject } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { flattenSidebar } from "ngxdocs-core/page-tree";

import { SUPPORTED_LOCALES } from "./locale";
import { getSidebar } from "./sidebar";

const SITE_NAME = "Ngxdocs";
const SITE_URL = "https://ngxdocs.dev";
const DEFAULT_DESCRIPTION =
  "A complete Angular-native documentation framework powered by Analog.";
const DEFAULT_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

export interface DocSeoAttributes {
  readonly title?: string;
  readonly description?: string;
  readonly canonical?: string;
  readonly image?: string;
  readonly ogImage?: string;
  readonly imageAlt?: string;
  readonly keywords?: string | readonly string[];
  readonly author?: string;
  readonly authors?: readonly string[];
  readonly published?: string;
  readonly lastUpdated?: string;
  readonly noindex?: boolean;
}

@Injectable({ providedIn: "root" })
export class DocSeo {
  private readonly meta = inject(Meta);
  private readonly titleSvc = inject(Title);
  private readonly doc = inject(DOCUMENT);
  private readonly filesMap = injectContentFilesMap();

  apply(
    slug: string,
    attrs: DocSeoAttributes,
    locale: string | null,
    content?: string
  ): void {
    const fileSlug = slug || "quick-start";
    const routePath = slug ? `/docs/${slug}` : "/docs";
    const title =
      attrs.title ??
      flattenSidebar(getSidebar(), locale).find((entry) => entry.id === slug)
        ?.label ??
      firstHeadingOf(content) ??
      "Documentation";
    const canonicalPath = locale ? `/${locale}${routePath}` : routePath;
    const imagePath = locale
      ? `/api/og/${locale}/docs/${fileSlug}.webp`
      : `/api/og/docs/${fileSlug}.webp`;

    this.applyPage({
      ...attrs,
      canonical: attrs.canonical ?? canonicalPath,
      description: attrs.description ?? DEFAULT_DESCRIPTION,
      image: attrs.ogImage ?? attrs.image ?? imagePath,
      locale: locale ?? "en",
      routePath,
      title,
      type: "article",
    });
    this.applyDocAlternates(fileSlug, routePath);
  }

  applyHome(): void {
    this.applyPage({
      canonical: "/",
      description: DEFAULT_DESCRIPTION,
      image: "/api/og/home.webp",
      locale: "en",
      routePath: "/",
      title: "Angular documentation framework",
      type: "website",
    });
    this.replaceAlternateLinks([
      { href: `${SITE_URL}/`, hreflang: "en" },
      { href: `${SITE_URL}/`, hreflang: "x-default" },
    ]);
  }

  private applyPage(
    options: DocSeoAttributes & {
      title: string;
      description: string;
      canonical: string;
      image: string;
      locale: string;
      routePath: string;
      type: "article" | "website";
    }
  ): void {
    const pageTitle =
      options.type === "website"
        ? `${SITE_NAME} — ${options.title}`
        : `${options.title} | ${SITE_NAME}`;
    const canonicalHref = absoluteUrl(options.canonical);
    const imageHref = absoluteUrl(options.image);
    const imageType = imageMimeType(imageHref);
    const locale = openGraphLocale(options.locale);
    const robots = options.noindex ? "noindex, nofollow" : DEFAULT_ROBOTS;
    const authors = [
      ...(options.author ? [options.author] : []),
      ...(options.authors ?? []),
    ];

    this.titleSvc.setTitle(pageTitle);
    this.doc.documentElement.lang = options.locale;
    this.setName("description", options.description);
    this.setName("robots", robots);
    this.setName("googlebot", robots);
    this.setName(
      "keywords",
      typeof options.keywords === "string"
        ? options.keywords
        : options.keywords?.join(", ")
    );
    this.setName("author", authors.length ? authors.join(", ") : undefined);
    this.setName("twitter:card", "summary_large_image");
    this.setName("twitter:title", pageTitle);
    this.setName("twitter:description", options.description);
    this.setName("twitter:image", imageHref);
    this.setName("twitter:image:alt", options.imageAlt ?? options.title);

    this.setProperty("og:title", pageTitle);
    this.setProperty("og:description", options.description);
    this.setProperty("og:type", options.type);
    this.setProperty("og:site_name", SITE_NAME);
    this.setProperty("og:locale", locale);
    this.setOpenGraphLocaleAlternates(options.locale);
    this.setProperty("og:url", canonicalHref);
    this.setProperty("og:image", imageHref);
    this.setProperty("og:image:secure_url", imageHref);
    this.setProperty("og:image:type", imageType);
    this.setProperty("og:image:width", "1200");
    this.setProperty("og:image:height", "630");
    this.setProperty("og:image:alt", options.imageAlt ?? options.title);
    this.setProperty("article:published_time", options.published);
    this.setProperty("article:modified_time", options.lastUpdated);

    this.setCanonical(canonicalHref);
    this.setRssDiscovery();
    this.setStructuredData(
      options.type === "website"
        ? homeStructuredData(canonicalHref, imageHref, options.description)
        : docStructuredData({
            canonicalHref,
            description: options.description,
            imageHref,
            locale: options.locale,
            modified: options.lastUpdated,
            published: options.published,
            routePath: options.routePath,
            title: options.title,
          })
    );
  }

  private applyDocAlternates(fileSlug: string, routePath: string): void {
    const filePaths = new Set(Object.keys(this.filesMap));
    const alternates: { href: string; hreflang: string }[] = [];
    if (filePaths.has(`/src/content/${fileSlug}.md`)) {
      alternates.push(
        { href: `${SITE_URL}${routePath}`, hreflang: "en" },
        { href: `${SITE_URL}${routePath}`, hreflang: "x-default" }
      );
    }
    for (const locale of SUPPORTED_LOCALES) {
      if (filePaths.has(`/src/content/${locale}/${fileSlug}.md`)) {
        alternates.push({
          href: `${SITE_URL}/${locale}${routePath}`,
          hreflang: locale,
        });
      }
    }
    this.replaceAlternateLinks(alternates);
  }

  private replaceAlternateLinks(
    links: readonly { href: string; hreflang: string }[]
  ): void {
    this.doc.head
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .forEach((element) => element.remove());
    for (const { href, hreflang } of links) {
      const link = this.doc.createElement("link");
      link.rel = "alternate";
      link.setAttribute("hreflang", hreflang);
      link.href = href;
      this.doc.head.appendChild(link);
    }
  }

  private setCanonical(href: string): void {
    let canonical = this.doc.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    if (!canonical) {
      canonical = this.doc.createElement("link");
      canonical.rel = "canonical";
      this.doc.head.appendChild(canonical);
    }
    canonical.href = href;
  }

  private setOpenGraphLocaleAlternates(activeLocale: string): void {
    this.doc.head
      .querySelectorAll('meta[property="og:locale:alternate"]')
      .forEach((element) => element.remove());
    for (const locale of SUPPORTED_LOCALES) {
      if (locale === activeLocale) {
        continue;
      }
      this.meta.addTag({
        content: openGraphLocale(locale),
        property: "og:locale:alternate",
      });
    }
  }

  private setRssDiscovery(): void {
    let rss = this.doc.head.querySelector<HTMLLinkElement>(
      'link[rel="alternate"][type="application/rss+xml"]'
    );
    if (!rss) {
      rss = this.doc.createElement("link");
      rss.rel = "alternate";
      rss.type = "application/rss+xml";
      rss.title = `${SITE_NAME} documentation updates`;
      this.doc.head.appendChild(rss);
    }
    rss.href = `${SITE_URL}/rss.xml`;
  }

  private setName(name: string, content: string | undefined): void {
    const selector = `name="${name}"`;
    if (content) {
      this.meta.updateTag({ content, name }, selector);
    } else {
      this.meta.removeTag(selector);
    }
  }

  private setProperty(property: string, content: string | undefined): void {
    const selector = `property="${property}"`;
    if (content) {
      this.meta.updateTag({ content, property }, selector);
    } else {
      this.meta.removeTag(selector);
    }
  }

  private setStructuredData(value: Readonly<Record<string, unknown>>): void {
    let script = this.doc.head.querySelector<HTMLScriptElement>(
      "#ngxdocs-structured-data"
    );
    if (!script) {
      script = this.doc.createElement("script");
      script.id = "ngxdocs-structured-data";
      script.type = "application/ld+json";
      this.doc.head.appendChild(script);
    }
    script.textContent = JSON.stringify(value).replaceAll(
      "<",
      String.raw`\u003c`
    );
  }
}

function homeStructuredData(
  url: string,
  image: string,
  description: string
): Readonly<Record<string, unknown>> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": `${url}#website`,
        "@type": "WebSite",
        description,
        image,
        inLanguage: "en",
        name: SITE_NAME,
        url,
      },
      {
        "@id": `${url}#organization`,
        "@type": "Organization",
        logo: `${SITE_URL}/img/logos/ngxdocs-logo.svg`,
        name: "Tarkaworks",
        url: "https://github.com/tarkaworks",
      },
    ],
  };
}

function docStructuredData(options: {
  canonicalHref: string;
  description: string;
  imageHref: string;
  locale: string;
  modified?: string;
  published?: string;
  routePath: string;
  title: string;
}): Readonly<Record<string, unknown>> {
  const breadcrumbs = [
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Documentation", url: `${SITE_URL}/docs` },
  ];
  if (options.routePath !== "/docs") {
    breadcrumbs.push({ name: options.title, url: options.canonicalHref });
  }
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": `${SITE_URL}/#website`,
        "@type": "WebSite",
        description: DEFAULT_DESCRIPTION,
        inLanguage: "en",
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
      {
        "@id": `${SITE_URL}/#organization`,
        "@type": "Organization",
        logo: `${SITE_URL}/img/logos/ngxdocs-logo.svg`,
        name: "Tarkaworks",
        url: "https://github.com/tarkaworks",
      },
      {
        "@type": "TechArticle",
        ...(options.modified ? { dateModified: options.modified } : {}),
        ...(options.published ? { datePublished: options.published } : {}),
        description: options.description,
        headline: options.title,
        image: options.imageHref,
        inLanguage: options.locale,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntityOfPage: options.canonicalHref,
        publisher: { "@id": `${SITE_URL}/#organization` },
        url: options.canonicalHref,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((item, index) => ({
          "@type": "ListItem",
          item: item.url,
          name: item.name,
          position: index + 1,
        })),
      },
    ],
  };
}

function absoluteUrl(value: string): string {
  return new URL(value, `${SITE_URL}/`).href;
}

function imageMimeType(url: string): string {
  if (/\.png(?:$|\?)/i.test(url)) {
    return "image/png";
  }
  if (/\.jpe?g(?:$|\?)/i.test(url)) {
    return "image/jpeg";
  }
  if (/\.avif(?:$|\?)/i.test(url)) {
    return "image/avif";
  }
  if (/\.svg(?:$|\?)/i.test(url)) {
    return "image/svg+xml";
  }
  return "image/webp";
}

function openGraphLocale(locale: string): string {
  if (locale === "en") {
    return "en_US";
  }
  return locale.replace("-", "_");
}

function firstHeadingOf(content: string | undefined): string | undefined {
  if (!content) {
    return undefined;
  }
  return /^#\s+(.+)$/m.exec(content)?.[1].trim();
}
