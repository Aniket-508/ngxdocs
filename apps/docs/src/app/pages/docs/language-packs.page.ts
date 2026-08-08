import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { createLanguageRuntime, translate, zhCN, zhTW } from "@ngxdocs/language";
import { zhCN as compatibleZhCN } from "@ngxdocs/language/zh-cn";
import { zhTW as compatibleZhTW } from "@ngxdocs/language/zh-tw";
import { DocSeo } from "../../seo";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="docs-language-page" data-language-packs>
      <header>
        <p>Internationalization</p>
        <h1>Shared language packs</h1>
        <p>One typed message contract across the core, UI, and API documentation packages.</p>
        <p>{{ compatibleNames }}</p>
      </header>
      <div class="language-grid">
        @for (example of examples; track example.locale) {
          <section [attr.lang]="example.locale">
            <h2>{{ example.name }}</h2>
            <dl>
              <div>
                <dt>Search</dt>
                <dd>{{ example.search }}</dd>
              </div>
              <div>
                <dt>Image zoom</dt>
                <dd>{{ example.closeImage }}</dd>
              </div>
              <div>
                <dt>Request body</dt>
                <dd>{{ example.requestBody }}</dd>
              </div>
              <div>
                <dt>Next page</dt>
                <dd>{{ example.nextPage }}</dd>
              </div>
            </dl>
          </section>
        }
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .docs-language-page {
      display: grid;
      gap: 2rem;
      padding-block: 1rem;
    }
    header > p:first-child {
      color: var(--brand);
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .language-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: 1rem;
    }
    section {
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1rem;
    }
    dl,
    dl div {
      display: grid;
      gap: 0.5rem;
    }
    dl div {
      grid-template-columns: 1fr 1fr;
      border-top: 1px solid var(--border);
      padding-top: 0.5rem;
    }
    dt {
      color: var(--fg-muted);
    }
    dd {
      margin: 0;
    }
  `,
})
export default class LanguagePacksPage {
  readonly compatibleNames = [compatibleZhCN().name, compatibleZhTW().name].join(" · ");
  readonly examples = [zhCN(), zhTW()].map((preset) => {
    const runtime = createLanguageRuntime(preset);
    return {
      locale: preset.locale,
      name: preset.displayName,
      search: translate(preset, "search"),
      requestBody: translate(preset, "requestBody"),
      nextPage: translate(preset, "nextPage"),
      closeImage: runtime.messagesFor("image-zoom").closeImage,
    };
  });

  constructor() {
    inject(DocSeo).apply(
      "language-packs",
      {
        title: "Language packs",
        description: "Typed shared translations from @ngxdocs/language.",
      },
      null,
    );
  }
}
