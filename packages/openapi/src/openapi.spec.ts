import {
  bundleOpenApiDocument,
  createOpenApiRequest,
  createOpenApiSource,
  executeOpenApiRequest,
  generateRequestSample,
  getOpenApiEndpoints,
  type OpenApiDocument,
} from "./index";
import { defineI18nOpenAPI } from "ngxdocs-openapi/i18n";
import { createBrowserFetcher } from "ngxdocs-openapi/playground/client";
import {
  createCodeUsageGeneratorRegistry,
  pathnameFromRequest,
} from "ngxdocs-openapi/requests/generators";
import { registerDefault } from "ngxdocs-openapi/requests/generators/all";
import { scalarConfig } from "ngxdocs-openapi/scalar";
import { loadOpenApiDocument as loadFromServer } from "ngxdocs-openapi/server";
import { createOpenAPIPage } from "ngxdocs-openapi/ui";
import { createOpenAPIPageBase } from "ngxdocs-openapi/ui/base";
import { createClientAPIPage } from "ngxdocs-openapi/ui/create-client";

const document: OpenApiDocument = {
  openapi: "3.1.0",
  info: { title: "Pets", version: "1.0.0" },
  servers: [{ url: "https://api.example.com" }],
  paths: {
    "/pets/{id}": {
      get: {
        operationId: "getPet",
        summary: "Get pet",
        tags: ["Pets"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Pet found" } },
      },
    },
  },
};

describe("OpenAPI source", () => {
  it("creates virtual pages and request examples", () => {
    const endpoint = getOpenApiEndpoints(document)[0];
    expect(endpoint.slug).toBe("get-pet");
    expect(generateRequestSample(endpoint, document.servers![0].url)).toContain(
      'GET "https://api.example.com/pets/{id}"',
    );
    expect(createOpenApiSource(document).getPage("get-pet")?.data.badge).toBe("GET");
  });

  it("loads and bundles local and remote references", async () => {
    const bundled = await bundleOpenApiDocument({
      ...document,
      components: {
        schemas: { Pet: { type: "object", properties: { id: { type: "string" } } } },
      },
      paths: {
        "/pets": {
          get: {
            responses: {
              "200": {
                description: "ok",
                content: { "application/json": { schema: { $ref: "#/components/schemas/Pet" } } },
              },
            },
          },
        },
      },
    });
    expect(
      bundled.paths["/pets"].get?.responses?.["200"].content?.["application/json"].schema,
    ).toMatchObject({
      type: "object",
      properties: { id: { type: "string" } },
    });
  });

  it("creates authenticated requests and executes the playground fetcher", async () => {
    const secured: OpenApiDocument = {
      ...document,
      security: [{ bearer: [] }],
      components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } },
    };
    const endpoint = getOpenApiEndpoints(secured)[0];
    const request = createOpenApiRequest(secured, endpoint, "https://api.example.com", {
      path: { id: "pet one" },
      auth: { bearer: { token: "secret" } },
    });
    expect(request.url).toContain("/pets/pet%20one");
    expect(request.headers.get("authorization")).toBe("Bearer secret");
    const fetcher = vi.fn(async () => Response.json({ id: "pet one" }, { status: 200 }));
    await expect(executeOpenApiRequest(request, fetcher)).resolves.toMatchObject({
      status: 200,
      body: { id: "pet one" },
    });
  });

  it("includes webhook operations in the generated source", () => {
    const withWebhook: OpenApiDocument = {
      ...document,
      webhooks: {
        petChanged: {
          post: { operationId: "petChanged", responses: { "204": { description: "accepted" } } },
        },
      },
    };
    expect(getOpenApiEndpoints(withWebhook)).toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: "webhook", slug: "pet-changed" })]),
    );
  });

  it("generates requests for all default language adapters", () => {
    const registry = registerDefault(createCodeUsageGeneratorRegistry());
    const request = {
      method: "post",
      url: "https://api.example.com/pets/one",
      path: { id: { value: "one" } },
      query: { expand: { values: ["owner"] } },
      header: { accept: { value: "application/json" } },
      cookie: {},
      body: { name: "Milo" },
      bodyMediaType: "application/json",
    };
    expect(pathnameFromRequest("/pets/{id}", request)).toBe("/pets/one?expand=owner");
    for (const language of ["curl", "js", "go", "python", "java", "csharp", "rust"]) {
      expect(registry.generate(language, request).length).toBeGreaterThan(20);
    }
  });

  it("publishes Angular UI, server, scalar, playground, and i18n adapters", async () => {
    expect(createOpenAPIPage()).toBe(createClientAPIPage());
    expect(createOpenAPIPageBase()).toBe(createOpenAPIPage());
    expect(scalarConfig(document, { theme: "purple" })).toMatchObject({ theme: "purple" });
    expect(defineI18nOpenAPI({ en: { send: "Run" } }).en.send).toBe("Run");
    await expect(loadFromServer(JSON.stringify(document))).resolves.toMatchObject({
      openapi: "3.1.0",
    });
    const fetcher = createBrowserFetcher({ fetch: async () => Response.json({ ok: true }) });
    await expect(fetcher(new Request("https://api.example.com"))).resolves.toMatchObject({
      status: 200,
      body: { ok: true },
    });
  });
});
