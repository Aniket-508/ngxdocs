import { ChangeDetectionStrategy, Component } from "@angular/core";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "docs-site-footer",
  template: `
    <footer class="site-footer">
      <div class="site-footer-inner">
        <p>
          Built by
          <a href="https://www.aniketpawar.com/">Aniket Pawar</a>. The source
          code is available on
          <a href="https://github.com/tarkaworks/ngxdocs">GitHub</a>.
        </p>
        <p class="site-footer-meta">
          <span>
            © 2026
            <a href="https://github.com/tarkaworks">Tarkaworks</a>
          </span>
          <a
            class="site-footer-social"
            href="https://x.com/tarkaworks"
            aria-label="Tarkaworks on X"
          >
            <svg
              aria-hidden="true"
              fill="currentColor"
              focusable="false"
              viewBox="0 0 24 24"
            >
              <path
                d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
              />
            </svg>
            <span class="sr-only">Tarkaworks on X</span>
          </a>
        </p>
      </div>
    </footer>
  `,
})
export class SiteFooter {}
