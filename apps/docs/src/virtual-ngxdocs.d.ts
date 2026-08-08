declare module "virtual:ngxdocs/docs-manifest" {
  interface DocsManifestPage {
    route: string;
    source: string;
    title: string;
    description?: string;
  }

  const manifest: {
    pages: DocsManifestPage[];
    packages: string[];
  };

  export default manifest;
}
