export interface OpenApiTranslations {
  playground: string;
  send: string;
  responses: string;
  parameters: string;
}
export function openapiTranslations(
  translations: Partial<OpenApiTranslations> = {}
): OpenApiTranslations {
  return {
    parameters: "Parameters",
    playground: "Playground",
    responses: "Responses",
    send: "Send",
    ...translations,
  };
}
export function defineI18nOpenAPI<Language extends string>(
  languages: Record<Language, Partial<OpenApiTranslations>>
) {
  return Object.fromEntries(
    Object.entries(languages).map(([language, value]) => [
      language,
      openapiTranslations(value as Partial<OpenApiTranslations>),
    ])
  ) as Record<Language, OpenApiTranslations>;
}
