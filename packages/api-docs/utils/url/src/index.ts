export function joinURL(base: string, pathname: string): string {
  return `${base.replace(/\/$/, "")}/${pathname.replace(/^\//, "")}`;
}
export function resolveServerUrl(
  template: string,
  variables: Record<string, string>
): string {
  return template.replaceAll(
    /\{([^}]+)\}/g,
    (_match, name: string) => variables[name] ?? `{${name}}`
  );
}
