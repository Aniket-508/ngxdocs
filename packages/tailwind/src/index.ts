export const ngxdocsTypographyTokens = {
  body: "var(--fg)",
  border: "var(--border)",
  codeBackground: "var(--code-bg)",
  link: "var(--link)",
  muted: "var(--fg-muted)",
} as const;

export type NgxdocsTypographyToken = keyof typeof ngxdocsTypographyTokens;

/** CSS variables consumed by the typography plugin and ngxdocs UI packages. */
export function createNgxdocsThemeCss(
  overrides: Partial<Record<NgxdocsTypographyToken, string>> = {}
): string {
  const values = { ...ngxdocsTypographyTokens, ...overrides };
  return `:root {\n${Object.entries(values)
    .map(([key, value]) => `  --ngxdocs-${toKebabCase(key)}: ${value};`)
    .join("\n")}\n}`;
}

function toKebabCase(value: string): string {
  return value.replaceAll(
    /[A-Z]/g,
    (character) => `-${character.toLowerCase()}`
  );
}
