export interface Translations {
  arguments: string;
  deprecated: string;
  fields: string;
  headers: string;
  mutation: string;
  query: string;
  returns: string;
  run: string;
  subscription: string;
  variables: string;
}

export interface GraphQlTranslationExtension {
  readonly keys: readonly (keyof Translations)[];
}

const keys = [
  "arguments",
  "deprecated",
  "fields",
  "headers",
  "mutation",
  "query",
  "returns",
  "run",
  "subscription",
  "variables",
] as const satisfies readonly (keyof Translations)[];

export function graphqlTranslations(): GraphQlTranslationExtension {
  return { keys };
}
