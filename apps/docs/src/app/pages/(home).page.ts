import { ChangeDetectionStrategy, Component } from "@angular/core";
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
  lucideZap,
} from "@ng-icons/lucide";

@Component({
  selector: "docs-home",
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
      lucideZap,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="landing">
      <section class="landing-hero-shell">
        <div class="landing-hero-orb" aria-hidden="true"></div>
        <div class="landing-hero-copy">
          <a routerLink="/docs/introduction" class="landing-eyebrow">
            <span></span>
            Angular-native documentation
            <ng-icon name="lucideArrowRight" size="13" aria-hidden="true" />
          </a>
          <h1>Documentation that feels <em>at home in Angular.</em></h1>
          <p>
            A complete documentation framework for Analog with typed content, beautiful layouts,
            fast search, and static delivery—all composed with Angular.
          </p>
          <div class="landing-hero-actions">
            <a routerLink="/docs/getting-started" class="landing-button is-primary">
              Get started
              <ng-icon name="lucideArrowRight" size="15" aria-hidden="true" />
            </a>
            <a routerLink="/docs/components/overview" class="landing-button">Explore components</a>
          </div>
        </div>

        <div class="landing-product-preview" aria-label="ngxdocs documentation interface preview">
          <div class="landing-preview-topbar">
            <div class="landing-preview-brand">
              <img src="/img/logos/ngxdocs-logo.svg" alt="" width="22" height="22" />
              <strong>ngxdocs</strong>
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
              <span class="is-active">Introduction</span>
              <span>Getting Started</span>
              <span>Configuration</span>
              <strong>Core concepts</strong>
              <span>Source API</span>
              <span>Page tree</span>
              <strong>Components</strong>
              <span>Overview</span>
              <span>Markdown</span>
            </aside>
            <article class="landing-preview-article">
              <span class="landing-preview-pill">Start here</span>
              <h2>Introduction</h2>
              <p class="landing-preview-lead">
                Build fast, beautiful documentation with Angular's application model and Analog's
                full-stack foundation.
              </p>
              <div class="landing-preview-actions"><span>Copy Page</span><span>⌄</span></div>
              <hr />
              <p>
                ngxdocs combines a framework-agnostic content model with Angular-native components
                and a polished default theme.
              </p>
              <div class="landing-preview-callout">
                <strong>Angular by default</strong>
                <span>Signals, standalone components, providers, and dependency injection.</span>
              </div>
              <h3>Why ngxdocs?</h3>
              <div class="landing-preview-lines"><span></span><span></span><span></span></div>
            </article>
            <aside class="landing-preview-toc" aria-hidden="true">
              <strong>On this page</strong>
              <span class="is-active">Why ngxdocs?</span>
              <span>Architecture</span>
              <span>Where to go next</span>
            </aside>
          </div>
        </div>
      </section>

      <section class="landing-intro">
        <p class="landing-kicker">One coherent toolkit</p>
        <h2>Everything needed to turn content into a great documentation experience.</h2>
        <p>
          Start with polished defaults, replace any layer, or consume the headless primitives in
          your own Angular design system.
        </p>
      </section>

      <section class="landing-feature-grid" aria-label="Framework features">
        @for (feature of features; track feature.title; let index = $index) {
          <article class="landing-feature" [class.is-wide]="index === 0 || index === 5">
            <span class="landing-feature-icon">
              <ng-icon [name]="feature.icon" size="18" aria-hidden="true" />
            </span>
            <div>
              <h3>{{ feature.title }}</h3>
              <p>{{ feature.description }}</p>
            </div>
            @if (index === 0) {
              <div class="landing-search-demo" aria-hidden="true">
                <ng-icon name="lucideSearch" size="15" />
                <span>Search pages, headings, and APIs…</span>
                <kbd>⌘K</kbd>
              </div>
            }
            @if (index === 5) {
              <div class="landing-output-demo" aria-hidden="true">
                <span>llms.txt</span><span>sitemap.xml</span><span>static HTML</span>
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
            Content adapters normalize your sources. Core builds navigation, search, and metadata.
            UI provides accessible Angular components. Each boundary is typed and replaceable.
          </p>
          <a routerLink="/docs/core-concepts/source-api">
            Read the architecture guide
            <ng-icon name="lucideArrowRight" size="14" aria-hidden="true" />
          </a>
        </div>
        <div class="landing-stack" aria-label="ngxdocs package layers">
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
          <span>Build on Analog. Compose with Angular. Ship static, fast, and accessible.</span>
        </div>
        <a routerLink="/docs/getting-started" class="landing-button is-light">
          Start building
          <ng-icon name="lucideArrowRight" size="15" aria-hidden="true" />
        </a>
      </section>
    </main>
  `,
})
export default class HomePage {
  readonly features = [
    {
      icon: "lucideSearch",
      title: "Instant search",
      description: "Keyboard-first local search generated from your content collection.",
    },
    {
      icon: "lucideFileText",
      title: "Content sources",
      description: "A normalized source API for Markdown, CMS data, and custom adapters.",
    },
    {
      icon: "lucideBraces",
      title: "Rich authoring",
      description: "Shiki, tabs, callouts, typed APIs, tables, and composable transforms.",
    },
    {
      icon: "lucideBlocks",
      title: "Angular primitives",
      description: "Signals, standalone components, CDK behavior, and dependency injection.",
    },
    {
      icon: "lucidePalette",
      title: "Themeable UI",
      description: "Accessible responsive layouts with semantic tokens and dark mode.",
    },
    {
      icon: "lucideBot",
      title: "Ready for every reader",
      description: "Static pages, metadata, LLM exports, sitemaps, and link validation.",
    },
  ] as const;

  readonly layers = [
    { name: "Content", detail: "Load, validate, transform", package: "@ngxdocs/content" },
    { name: "Core", detail: "Page trees, search, i18n", package: "ngxdocs-core" },
    { name: "UI", detail: "Layouts and components", package: "ngxdocs-ui" },
  ] as const;
}
