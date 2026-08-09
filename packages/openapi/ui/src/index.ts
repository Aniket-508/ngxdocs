import { OpenApiReference } from "ngxdocs-openapi";
import type { OpenApiDocument } from "ngxdocs-openapi";
export { OpenApiReference } from "ngxdocs-openapi";
export interface CreateOpenAPIPageOptions {
  defaultDocument?: OpenApiDocument;
}
export interface OpenAPIPageProps {
  document: OpenApiDocument;
}
export type ApiPageProps = OpenAPIPageProps;
export function createOpenAPIPage(_options: CreateOpenAPIPageOptions = {}) {
  return OpenApiReference;
}
