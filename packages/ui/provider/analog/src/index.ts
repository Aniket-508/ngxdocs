import { makeEnvironmentProviders } from "@angular/core";
import type { EnvironmentProviders } from "@angular/core";
import type { DocsSearchResult, SidebarNode } from "ngxdocs-core";
import type { AnalogDocsFrameworkOptions } from "ngxdocs-core/framework/analog";
import { provideAnalogDocsFramework } from "ngxdocs-core/framework/analog";
import { provideBaseUi } from "ngxdocs-ui";
import type { BaseUiTranslations } from "ngxdocs-ui";

export interface ProvideNgxdocsOptions {
  readonly framework?: AnalogDocsFrameworkOptions;
  readonly translations?: Partial<BaseUiTranslations>;
  readonly search?: {
    search(query: string): Promise<readonly DocsSearchResult[]>;
  };
  readonly tree?: readonly SidebarNode[];
}

/** Configure Ngxdocs UI and its Analog router bridge in one provider call. */
export function provideNgxdocs(
  options: ProvideNgxdocsOptions = {}
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAnalogDocsFramework(options.framework),
    provideBaseUi({
      search: options.search,
      translations: options.translations,
      tree: options.tree,
    }),
  ]);
}

export { provideAnalogDocsFramework, provideBaseUi };
