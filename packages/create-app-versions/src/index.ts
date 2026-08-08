export const versionCatalog = {
  "@analogjs/content": "^2.6.0",
  "@analogjs/platform": "^2.6.0",
  "@analogjs/router": "^2.6.0",
  "@analogjs/vite-plugin-angular": "^2.6.4",
  "@angular/compiler-cli": "^22.0.0",
  "@angular/common": "^22.0.0",
  "@angular/core": "^22.0.0",
  "@angular/forms": "^22.0.0",
  "@angular/platform-browser": "^22.0.0",
  "@angular/router": "^22.0.0",
  "@ngxdocs/api-docs": "^0.1.0",
  "@ngxdocs/content": "^0.1.0",
  "@ngxdocs/schema-form": "^0.1.0",
  "@ngxdocs/shadcn": "^0.1.0",
  "@ngxdocs/tailwind": "^0.1.0",
  "@ngxdocs/vite": "^0.1.0",
  "@tailwindcss/vite": "^4.0.0",
  "ngxdocs-core": "^0.1.0",
  "ngxdocs-mdx": "^0.1.0",
  "ngxdocs-search": "^0.1.0",
  "ngxdocs-ui": "^0.1.0",
  rxjs: "^7.8.0",
  tailwindcss: "^4.0.0",
  tslib: "^2.8.0",
  typescript: "~6.0.0",
  vite: "^8.0.0",
  "zone.js": "^0.16.0",
} as const;

export type CatalogPackage = keyof typeof versionCatalog;

export function getCatalogVersion(name: CatalogPackage): string {
  return versionCatalog[name];
}

export function applyVersionCatalog<T extends Record<string, string>>(
  dependencies: T,
): { [K in keyof T]: string } {
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, version]) => [
      name,
      name in versionCatalog ? versionCatalog[name as CatalogPackage] : version,
    ]),
  ) as { [K in keyof T]: string };
}
