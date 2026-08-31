import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideArrowRight,
  lucideBlocks,
  lucideBot,
  lucideBraces,
  lucideFileText,
  lucidePalette,
  lucideSearch,
} from "@ng-icons/lucide";

import { DocSeo } from "../seo";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, RouterLink],
  providers: [
    provideIcons({
      lucideArrowRight,
      lucideBlocks,
      lucideBot,
      lucideBraces,
      lucideFileText,
      lucidePalette,
      lucideSearch,
    }),
  ],
  selector: "docs-home",
  template: `
    <main class="landing">
      <section class="landing-hero-shell">
        <div class="landing-hero-orb" aria-hidden="true"></div>
        <div class="landing-hero-copy">
          <a routerLink="/docs" class="landing-eyebrow">
            <span></span>
            Angular-native documentation
            <ng-icon name="lucideArrowRight" size="13" aria-hidden="true" />
          </a>
          <h1>Documentation that feels <em>at home in Angular.</em></h1>
          <p>
            A complete documentation framework for Analog with typed content,
            beautiful layouts, fast search, and static delivery—all composed
            with Angular.
          </p>
          <div class="landing-hero-actions">
            <a routerLink="/docs" class="landing-button is-primary">
              Get started
              <ng-icon name="lucideArrowRight" size="15" aria-hidden="true" />
            </a>
            <a routerLink="/docs/ui/components" class="landing-button"
              >Explore components</a
            >
          </div>
        </div>

        <div
          class="landing-product-preview"
          aria-label="Ngxdocs documentation interface preview"
        >
          <div class="landing-preview-topbar">
            <div class="landing-preview-brand">
              <img
                src="/img/logos/ngxdocs-logo.svg"
                alt=""
                width="22"
                height="22"
              />
              <strong>Ngxdocs</strong>
            </div>
            <div class="landing-preview-search">
              <ng-icon name="lucideSearch" size="13" aria-hidden="true" />
              Search documentation…
              <kbd>⌘K</kbd>
            </div>
            <span class="landing-preview-avatar" aria-hidden="true"></span>
          </div>
          <div class="landing-preview-grid">
            <aside class="landing-preview-sidebar" aria-hidden="true">
              <span class="is-active">Quick Start</span>
              <span>What is Ngxdocs?</span>
              <span>Comparisons</span>
              <strong>Writing</strong>
              <span>Page conventions</span>
              <span>Markdown</span>
              <strong>UI</strong>
              <span>Components</span>
              <span>Layouts</span>
            </aside>
            <article class="landing-preview-article">
              <span class="landing-preview-pill">Start here</span>
              <h2>Quick Start</h2>
              <p class="landing-preview-lead">
                Build fast, beautiful documentation with Angular's application
                model and Analog's full-stack foundation.
              </p>
              <div class="landing-preview-actions">
                <span>Copy Page</span><span>⌄</span>
              </div>
              <hr />
              <p>
                Ngxdocs combines a framework-agnostic content model with
                Angular-native components and a polished default theme.
              </p>
              <div class="landing-preview-callout">
                <strong>Angular by default</strong>
                <span
                  >Signals, standalone components, providers, and dependency
                  injection.</span
                >
              </div>
              <h3>Why Ngxdocs?</h3>
              <div class="landing-preview-lines">
                <span></span><span></span><span></span>
              </div>
            </article>
            <aside class="landing-preview-toc" aria-hidden="true">
              <strong>On this page</strong>
              <span class="is-active">Why Ngxdocs?</span>
              <span>Architecture</span>
              <span>Where to go next</span>
            </aside>
          </div>
        </div>
      </section>

      <section class="landing-intro">
        <p class="landing-kicker">One coherent toolkit</p>
        <h2>
          Everything needed to turn content into a great documentation
          experience.
        </h2>
        <p>
          Start with polished defaults, replace any layer, or consume the
          headless primitives in your own Angular design system.
        </p>
      </section>

      <section class="landing-feature-grid" aria-label="Framework features">
        @for (feature of features; track feature.title; let index = $index) {
          <article
            class="landing-feature"
            [class.is-wide]="index === 0 || index === 5"
          >
            <span class="landing-feature-icon">
              <ng-icon [name]="feature.icon" size="18" aria-hidden="true" />
            </span>
            <div>
              <h3>{{ feature.title }}</h3>
              <p>{{ feature.description }}</p>
            </div>
            @if (index === 0) {
              <div class="landing-search-demo" aria-hidden="true">
                <ng-icon name="lucideSearch" size="15" aria-hidden="true" />
                <span>Search pages, headings, and APIs…</span>
                <kbd>⌘K</kbd>
              </div>
            }
            @if (index === 5) {
              <div class="landing-output-demo" aria-hidden="true">
                <span>llms.txt</span><span>sitemap.xml</span
                ><span>static HTML</span>
              </div>
            }
          </article>
        }
      </section>

      <section class="landing-architecture">
        <div class="landing-architecture-copy">
          <p class="landing-kicker">Framework, not a template</p>
          <h2>Own every layer from Markdown to pixels.</h2>
          <p>
            Content adapters normalize your sources. Core builds navigation,
            search, and metadata. UI provides accessible Angular components.
            Each boundary is typed and replaceable.
          </p>
          <a routerLink="/docs/headless/source-api">
            Read the architecture guide
            <ng-icon name="lucideArrowRight" size="14" aria-hidden="true" />
          </a>
        </div>
        <div class="landing-stack" aria-label="Ngxdocs package layers">
          @for (layer of layers; track layer.name; let index = $index) {
            <div class="landing-stack-card" [style.--stack-index]="index">
              <span>0{{ index + 1 }}</span>
              <div>
                <strong>{{ layer.name }}</strong
                ><small>{{ layer.detail }}</small>
              </div>
              <code>{{ layer.package }}</code>
            </div>
          }
        </div>
      </section>

      <section class="landing-cta">
        <div>
          <p>Designed for the Angular ecosystem.</p>
          <h2>Give your documentation the same care as your product.</h2>
          <span
            >Build on Analog. Compose with Angular. Ship static, fast, and
            accessible.</span
          >
        </div>
        <a routerLink="/docs" class="landing-button is-light">
          Start building
          <ng-icon name="lucideArrowRight" size="15" aria-hidden="true" />
        </a>
      </section>
    </main>
  `,
})
export default class HomePage {
  private readonly seo = inject(DocSeo);

  constructor() {
    this.seo.applyHome();
  }

  readonly features = [
    {
      description:
        "Keyboard-first local search generated from your content collection.",
      icon: "lucideSearch",
      title: "Instant search",
    },
    {
      description:
        "A normalized source API for Markdown, CMS data, and custom adapters.",
      icon: "lucideFileText",
      title: "Content sources",
    },
    {
      description:
        "Shiki, tabs, callouts, typed APIs, tables, and composable transforms.",
      icon: "lucideBraces",
      title: "Rich authoring",
    },
    {
      description:
        "Signals, standalone components, CDK behavior, and dependency injection.",
      icon: "lucideBlocks",
      title: "Angular primitives",
    },
    {
      description:
        "Accessible responsive layouts with semantic tokens and dark mode.",
      icon: "lucidePalette",
      title: "Themeable UI",
    },
    {
      description:
        "Static pages, metadata, LLM exports, sitemaps, and link validation.",
      icon: "lucideBot",
      title: "Ready for every reader",
    },
  ] as const;

  readonly layers = [
    {
      detail: "Load, validate, transform",
      name: "Content",
      package: "@ngxdocs/content",
    },
    {
      detail: "Page trees, search, i18n",
      name: "Core",
      package: "ngxdocs-core",
    },
    { detail: "Layouts and components", name: "UI", package: "ngxdocs-ui" },
  ] as const;
}
