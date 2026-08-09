export interface I18nConfig<Language extends string = string> {
  defaultLanguage: Language;
  languages: readonly Language[];
  hideLocale?: "default-locale" | "never";
}

export interface I18nApi<
  Language extends string = string,
> extends I18nConfig<Language> {
  parse(pathname: string): { language: Language; pathname: string };
  format(pathname: string, language: Language): string;
}

export function defineI18n<const Language extends string>(
  config: I18nConfig<Language>
): I18nApi<Language> {
  const languages = new Set<string>(config.languages);
  return {
    ...config,
    format(pathname, language) {
      const normalized = `/${pathname.replace(/^\/+/, "")}`;
      if (
        language === config.defaultLanguage &&
        config.hideLocale === "default-locale"
      ) {
        return normalized;
      }
      return `/${language}${normalized === "/" ? "" : normalized}`;
    },
    parse(pathname) {
      const [first, ...rest] = pathname.replace(/^\/+/, "").split("/");
      if (languages.has(first)) {
        return { language: first as Language, pathname: `/${rest.join("/")}` };
      }
      return { language: config.defaultLanguage, pathname };
    },
  };
}

export interface TranslationPreset<Key extends string = string> {
  default: Readonly<Record<Key, string>>;
  translations?: Partial<Record<string, Partial<Record<Key, string>>>>;
}

export function defineTranslations<Key extends string = string>(
  preset?: TranslationPreset<Key>
) {
  return {
    extend<NextKey extends string>(extension: TranslationPreset<NextKey>) {
      return defineTranslations(extension);
    },
    get(language: string, key: Key): string {
      return (
        preset?.translations?.[language]?.[key] ??
        preset?.default?.[key] ??
        String(key)
      );
    },
  };
}

export interface I18nMiddlewareOptions<Language extends string = string> {
  i18n: I18nApi<Language>;
  resolveLanguage?: (request: Request) => Language | undefined;
}

export function createI18nMiddleware<Language extends string>(
  options: I18nMiddlewareOptions<Language>
) {
  return (request: Request): Response | undefined => {
    const url = new URL(request.url);
    const parsed = options.i18n.parse(url.pathname);
    if (
      parsed.language !== options.i18n.defaultLanguage ||
      url.pathname !== parsed.pathname
    ) {
      return undefined;
    }
    const language =
      options.resolveLanguage?.(request) ??
      (negotiateLanguage(request, options.i18n.languages) as
        | Language
        | undefined) ??
      options.i18n.defaultLanguage;
    const destination = options.i18n.format(url.pathname, language);
    if (destination === url.pathname) {
      return undefined;
    }
    return Response.redirect(new URL(destination + url.search, url), 307);
  };
}

export function negotiateLanguage(
  request: Request,
  languages: readonly string[]
): string | undefined {
  const accepted = request.headers.get("accept-language")?.split(",") ?? [];
  for (const entry of accepted) {
    const candidate = entry.split(";")[0].trim().toLowerCase();
    const match = languages.find(
      (language) =>
        language.toLowerCase() === candidate ||
        candidate.startsWith(`${language.toLowerCase()}-`)
    );
    if (match) {
      return match;
    }
  }
  return undefined;
}

export function rewritePath(source: string, destination: string): string {
  return destination.replaceAll(
    /\$(\d+)/g,
    (_match, index) => source.split("/")[Number(index)] ?? ""
  );
}

export function isMarkdownPreferred(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("text/markdown") && !accept.includes("text/html");
}
