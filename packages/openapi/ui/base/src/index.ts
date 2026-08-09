import { OpenApiReference } from "ngxdocs-openapi";

export interface OpenAPIPageBaseOptions {
  playground?: boolean;
}
export function createOpenAPIPageBase(_options: OpenAPIPageBaseOptions = {}) {
  return OpenApiReference;
}
