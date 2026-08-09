export interface ApiDocsTranslations {
  required: string;
  deprecated: string;
  schema: string;
  example: string;
}
export function apiDocsTranslations(
  value: Partial<ApiDocsTranslations> = {}
): ApiDocsTranslations {
  return {
    deprecated: "Deprecated",
    example: "Example",
    required: "Required",
    schema: "Schema",
    ...value,
  };
}
export function defineI18nApiDocs<Language extends string>(
  languages: Record<Language, Partial<ApiDocsTranslations>>
) {
  return Object.fromEntries(
    Object.entries(languages).map(([name, value]) => [
      name,
      apiDocsTranslations(value as Partial<ApiDocsTranslations>),
    ])
  ) as Record<Language, ApiDocsTranslations>;
}
