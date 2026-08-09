import type { Type } from "@angular/core";
import { GraphQlReference } from "@ngxdocs/graphql";
import type {
  GraphQLLinks,
  GraphQlOperationKind,
  PlaygroundRequest,
  PlaygroundResult,
} from "@ngxdocs/graphql";

export interface CreateGraphQLPageOptions {
  typeLinks?: (name: string) => string | undefined;
  operationLinks?: (
    kind: GraphQlOperationKind,
    name: string
  ) => string | undefined;
  playground?: {
    url?: string;
    allowUrlEdit?: boolean;
    headers?: Record<string, string>;
    fetcher?: (request: PlaygroundRequest) => Promise<PlaygroundResult>;
  };
  schemaUI?: { showExample?: boolean };
}

export interface GraphQLPageProps {
  payload: { links?: GraphQLLinks; sdl: string };
}

/** Return the Angular GraphQL reference and playground component. */
export function createGraphQLPage(
  _options: CreateGraphQLPageOptions = {}
): Type<GraphQlReference> {
  return GraphQlReference;
}

export { GraphQlReference };
