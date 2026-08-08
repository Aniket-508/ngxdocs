import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "docs-home",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="overflow-hidden">
      <section class="hero-grid relative border-b border-[var(--border)]">
        <div class="hero-glow" aria-hidden="true"></div>
        <div
          class="relative mx-auto grid max-w-7xl gap-12 px-6 pb-20 pt-20 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:px-8 lg:pb-28 lg:pt-28"
        >
          <div class="max-w-3xl">
            <a
              routerLink="/docs/introduction"
              class="mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[color-mix(in_srgb,var(--bg-elevated)_80%,transparent)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] shadow-sm backdrop-blur"
            >
              <span
                class="size-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_color-mix(in_srgb,#10b981_18%,transparent)]"
              ></span>
              Built for Angular 22 and Analog 2
              <span aria-hidden="true">→</span>
            </a>
            <h1
              class="text-balance text-5xl font-bold leading-[1.03] tracking-[-0.055em] text-[var(--fg)] sm:text-6xl lg:text-7xl"
            >
              Documentation that feels
              <span class="brand-gradient">native to Angular.</span>
            </h1>
            <p
              class="mt-7 max-w-2xl text-pretty text-lg leading-8 text-[var(--fg-muted)] sm:text-xl"
            >
              A headless, composable documentation framework for Analog. Content collections,
              beautiful layouts, search, code highlighting, and static generation—without React in
              the middle.
            </p>
            <div class="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                routerLink="/docs/getting-started"
                class="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_var(--brand-shadow)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--brand-hover)]"
              >
                Get started
                <span aria-hidden="true">→</span>
              </a>
              <a
                routerLink="/docs/core-concepts/source-api"
                class="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 text-sm font-semibold text-[var(--fg)] shadow-sm transition-colors hover:bg-[var(--bg-subtle)]"
              >
                Explore the source API
              </a>
            </div>
            <div
              class="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--fg-subtle)]"
            >
              <span class="flex items-center gap-1.5"
                ><span class="text-emerald-500">✓</span> SSR & SSG</span
              >
              <span class="flex items-center gap-1.5"
                ><span class="text-emerald-500">✓</span> Signal-first APIs</span
              >
              <span class="flex items-center gap-1.5"
                ><span class="text-emerald-500">✓</span> Accessible defaults</span
              >
              <span class="flex items-center gap-1.5"
                ><span class="text-emerald-500">✓</span> Zero-network search</span
              >
            </div>
          </div>

          <div class="relative mx-auto w-full max-w-xl lg:mx-0">
            <div class="code-orbit code-orbit-one" aria-hidden="true"></div>
            <div class="code-orbit code-orbit-two" aria-hidden="true"></div>
            <div
              class="code-window relative overflow-hidden rounded-2xl border border-[var(--code-window-border)] bg-[#0b1020] shadow-2xl shadow-slate-950/25"
            >
              <div class="flex h-11 items-center gap-2 border-b border-white/10 px-4">
                <span class="size-2.5 rounded-full bg-[#ff5f57]"></span>
                <span class="size-2.5 rounded-full bg-[#febc2e]"></span>
                <span class="size-2.5 rounded-full bg-[#28c840]"></span>
                <span class="ml-3 text-[11px] text-slate-500">docs/[[...slug]].page.ts</span>
              </div>
              <pre
                class="overflow-x-auto p-5 text-[13px] leading-7 text-slate-300 sm:p-7"
              ><code><span class="text-fuchsia-300">import</span> &#123; injectContent &#125; <span class="text-fuchsia-300">from</span> <span class="text-emerald-300">'&#64;analogjs/content'</span>;
<span class="text-fuchsia-300">import</span> &#123; DocsPage &#125; <span class="text-fuchsia-300">from</span> <span class="text-emerald-300">'&#64;ngxdocs/ui'</span>;

<span class="text-slate-500">// File routes, content, and UI compose naturally.</span>
<span class="text-sky-300">&#64;Component</span>(&#123;
  imports: [DocsPage],
  template: <span class="text-emerald-300">&#96;&lt;ngx-docs-page [page]="page()" /&gt;&#96;</span>,
&#125;)
<span class="text-fuchsia-300">export default class</span> <span class="text-amber-200">Page</span> &#123;
  <span class="text-sky-300">page</span> = toSignal(injectContent());
&#125;</code></pre>
              <div class="border-t border-white/10 bg-white/[.025] px-5 py-4 sm:px-7">
                <div class="flex items-center gap-3 text-xs text-slate-400">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg bg-red-500/15 font-bold text-red-300"
                    >A</span
                  >
                  Prerendered by Analog · Hydrated by Angular
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="border-b border-[var(--border)] bg-[var(--bg-subtle)]/55 py-20 sm:py-24">
        <div class="mx-auto max-w-7xl px-6 lg:px-8">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-[var(--brand)]">The complete toolkit</p>
            <h2 class="mt-3 text-3xl font-bold tracking-[-0.035em] text-[var(--fg)] sm:text-4xl">
              Everything your documentation needs.
            </h2>
            <p class="mt-4 text-lg leading-8 text-[var(--fg-muted)]">
              Start with the default UI, replace it piece by piece, or consume the headless source
              API directly.
            </p>
          </div>
          <div
            class="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-3"
          >
            @for (feature of features; track feature.title) {
              <article class="feature-card bg-[var(--bg-elevated)] p-6 sm:p-7">
                <span
                  class="mb-5 flex size-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-lg text-[var(--brand)]"
                  >{{ feature.icon }}</span
                >
                <h3 class="font-semibold text-[var(--fg)]">{{ feature.title }}</h3>
                <p class="mt-2 text-sm leading-6 text-[var(--fg-muted)]">
                  {{ feature.description }}
                </p>
              </article>
            }
          </div>
        </div>
      </section>

      <section class="py-20 sm:py-28">
        <div class="mx-auto max-w-7xl px-6 lg:px-8">
          <div class="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <span class="text-sm font-semibold text-[var(--brand)]"
                >Framework, not a template</span
              >
              <h2 class="mt-3 text-3xl font-bold tracking-[-0.035em] text-[var(--fg)] sm:text-4xl">
                Own the stack from Markdown to pixels.
              </h2>
              <p class="mt-5 text-lg leading-8 text-[var(--fg-muted)]">
                The source layer understands your content. Headless Angular primitives expose the
                behavior. The UI layer supplies polished defaults. Every boundary is typed and
                replaceable.
              </p>
              <a
                routerLink="/docs/core-concepts/source-api"
                class="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] hover:underline"
                >Read the architecture guide <span aria-hidden="true">→</span></a
              >
            </div>
            <div class="architecture-stack">
              @for (layer of layers; track layer.name; let index = $index) {
                <div class="architecture-layer" [style.--layer-index]="index">
                  <span class="architecture-index">0{{ index + 1 }}</span>
                  <span
                    ><strong>{{ layer.name }}</strong
                    ><small>{{ layer.detail }}</small></span
                  >
                  <span class="ml-auto text-[var(--fg-subtle)]">{{ layer.package }}</span>
                </div>
              }
            </div>
          </div>
        </div>
      </section>

      <section class="px-6 pb-20 sm:pb-28 lg:px-8">
        <div
          class="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#0b1020] px-6 py-14 text-center sm:px-12 sm:py-20"
        >
          <div class="cta-grid absolute inset-0 opacity-25" aria-hidden="true"></div>
          <div class="relative">
            <p class="text-sm font-semibold text-red-300">Angular deserves exceptional docs.</p>
            <h2
              class="mx-auto mt-3 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-5xl"
            >
              Build the documentation site you wanted to use.
            </h2>
            <p class="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-400">
              Analog’s full-stack foundation. Angular’s application model. A documentation
              experience inspired by the best.
            </p>
            <a
              routerLink="/docs/getting-started"
              class="mt-8 inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-slate-950 transition-transform hover:-translate-y-0.5"
              >Start building →</a
            >
          </div>
        </div>
      </section>
    </main>
  `,
})
export default class HomePage {
  readonly features = [
    {
      icon: "⌘",
      title: "Instant search",
      description:
        "Keyboard-first, weighted full-text search generated from your content collection.",
    },
    {
      icon: "◇",
      title: "Content sources",
      description: "A normalized source API for local Markdown today and custom adapters tomorrow.",
    },
    {
      icon: "#",
      title: "Rich Markdown",
      description:
        "Shiki highlighting, heading anchors, tabs, callouts, tables, and composable extensions.",
    },
    {
      icon: "↯",
      title: "Analog native",
      description:
        "File routing, SSR, prerendered pages, API routes, and Vite are first-class primitives.",
    },
    {
      icon: "◐",
      title: "Themeable UI",
      description:
        "Responsive, accessible defaults with semantic tokens and light, dark, and system themes.",
    },
    {
      icon: "AI",
      title: "LLM ready",
      description:
        "llms.txt, raw Markdown routes, sitemaps, metadata, and build-time link validation included.",
    },
  ] as const;

  readonly layers = [
    { name: "Content", detail: "Load, validate, transform", package: "@ngxdocs/content" },
    { name: "Core", detail: "Page trees, search, i18n", package: "ngxdocs-core" },
    { name: "UI", detail: "Layouts and components", package: "ngxdocs-ui" },
  ] as const;
}
