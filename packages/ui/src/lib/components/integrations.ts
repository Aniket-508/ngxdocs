import { isPlatformBrowser } from "@angular/common";
import type { AfterViewInit } from "@angular/core";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  inject,
  input,
} from "@angular/core";
import { injectDocsConfig, registerWebMcpDocs } from "ngxdocs-core";
import type { DocsAnalyticsConfig } from "ngxdocs-core";

function fontStack(
  value: string | readonly string[] | undefined
): string | undefined {
  if (typeof value === "string" || value === undefined) {
    return value;
  }
  return value.join(", ");
}

function appendScript(
  marker: string,
  attributes: Record<string, string>,
  text?: string,
  onLoad?: () => void
): void {
  if (document.querySelector(`script[data-ngxdocs-integration="${marker}"]`)) {
    return;
  }
  const script = document.createElement("script");
  script.dataset["ngxdocsIntegration"] = marker;
  for (const [name, value] of Object.entries(attributes)) {
    script.setAttribute(name, value);
  }
  if (text) {
    script.textContent = text;
  }
  if (onLoad) {
    script.addEventListener("load", onLoad, { once: true });
  }
  document.head.append(script);
}

function installAnalytics(config: DocsAnalyticsConfig | undefined): void {
  if (!config) {
    return;
  }
  if (config.provider === "vercel") {
    appendScript("vercel", { defer: "", src: "/_vercel/insights/script.js" });
    return;
  }
  if (config.provider === "plausible") {
    appendScript("plausible", {
      "data-domain": config.domain,
      defer: "",
      src: config.scriptUrl ?? "https://plausible.io/js/script.js",
    });
    return;
  }
  if (config.provider === "umami") {
    appendScript("umami", {
      "data-website-id": config.websiteId,
      defer: "",
      src: config.scriptUrl,
    });
    return;
  }
  if (config.provider === "ga4") {
    appendScript("ga4-loader", {
      async: "",
      src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.measurementId)}`,
    });
    appendScript(
      "ga4",
      {},
      `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(config.measurementId)});`
    );
    return;
  }
  appendScript(
    "posthog",
    {
      async: "",
      src: `${config.apiHost ?? "https://us.i.posthog.com"}/static/array.js`,
    },
    undefined,
    () => {
      const { posthog } = window as unknown as { posthog?: { init: Function } };
      posthog?.init(config.apiKey, {
        api_host: config.apiHost ?? "https://us.i.posthog.com",
      });
    }
  );
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", class: "ngxdocs-runtime-integrations" },
  selector: "ngxdocs-runtime-integrations",
  template: ``,
})
export class RuntimeIntegrations implements AfterViewInit {
  private readonly config = injectDocsConfig();
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const sans = fontStack(this.config.fonts?.sans);
    const mono = fontStack(this.config.fonts?.mono);
    if (sans) {
      document.documentElement.style.setProperty("--font-sans", sans);
    }
    if (mono) {
      document.documentElement.style.setProperty("--font-mono", mono);
    }
    installAnalytics(this.config.analytics);

    if (this.config.ai?.webMcp) {
      const controller = new AbortController();
      this.destroyRef.onDestroy(() => controller.abort());
      void registerWebMcpDocs({
        manifestUrl: this.config.ai.manifestUrl,
        signal: controller.signal,
      });
    }
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-provider]": "config.comments ? config.comments.provider : null",
    class: "ngxdocs-comments",
  },
  selector: "ngxdocs-comments",
  template: ``,
})
export class Comments implements AfterViewInit {
  protected readonly config = injectDocsConfig();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  readonly term = input<string>();

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.config.comments) {
      return;
    }
    const { comments } = this.config;
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    if (comments.provider === "giscus") {
      script.src = "https://giscus.app/client.js";
      const attributes: Record<string, string> = {
        category: comments.category,
        "category-id": comments.categoryId,
        "input-position": comments.inputPosition ?? "bottom",
        lang: comments.lang ?? "en",
        mapping: comments.mapping ?? "pathname",
        reactions: comments.reactions === false ? "0" : "1",
        repo: comments.repo,
        "repo-id": comments.repoId,
        theme: comments.theme ?? "preferred_color_scheme",
      };
      for (const [name, value] of Object.entries(attributes)) {
        script.setAttribute(`data-${name}`, value);
      }
    } else {
      script.src = "https://utteranc.es/client.js";
      script.setAttribute("repo", comments.repo);
      script.setAttribute(
        "issue-term",
        this.term() ?? comments.issueTerm ?? "pathname"
      );
      if (comments.label) {
        script.setAttribute("label", comments.label);
      }
      script.setAttribute("theme", comments.theme ?? "github-light");
    }
    this.host.nativeElement.append(script);
  }
}
