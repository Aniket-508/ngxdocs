import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  signal,
} from "@angular/core";
import { executeOpenApiRequest } from "ngxdocs-openapi";

export interface FetchResponseResult {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}
export type FetchResult = FetchResponseResult | { error: string };
export interface BrowserFetcherOptions {
  fetch?: typeof fetch;
}
export function createBrowserFetcher(options: BrowserFetcherOptions = {}) {
  return async (request: Request): Promise<FetchResult> => {
    try {
      return await executeOpenApiRequest(request, options.fetch);
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  };
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-openapi-playground",
  template: `<button type="button" (click)="send()" [disabled]="loading()">
      {{ loading() ? "Sending…" : "Send" }}
    </button>
    @if (result()) {
      <pre><code>{{ result() }}</code></pre>
    }`,
})
export class PlaygroundClient {
  readonly request = input.required<Request>();
  readonly completed = output<FetchResult>();
  readonly loading = signal(false);
  readonly result = signal("");
  async send(): Promise<void> {
    this.loading.set(true);
    const value = await createBrowserFetcher()(this.request());
    this.result.set(JSON.stringify(value, null, 2));
    this.completed.emit(value);
    this.loading.set(false);
  }
}
export default PlaygroundClient;
