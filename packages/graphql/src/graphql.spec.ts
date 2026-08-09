import { graphqlTranslations } from "../i18n/src/index";
import { createGraphQL } from "../server/src/index";
import { createGraphQLPage } from "../ui/src/index";
import {
  createGraphQlHistoryStore,
  createGraphQlSource,
  executeGraphQL,
  executeGraphQl,
  generateGraphQlOperationExample,
  getGraphQlOperations,
  getGraphQlTypes,
  getNamedTypeKind,
  introspectGraphQlEndpoint,
  loadGraphQlSchema,
  loadGraphQlSchemaInput,
} from "./index";

const schema = `
  "A package in the registry."
  type Package { name: String!, version: String!, maintainers: [Maintainer!]! }
  type Maintainer { email: String! }
  input PackageFilter { prefix: String, stable: Boolean = true }
  enum Channel { LATEST, BETA }
  type Query { package(name: String!, channel: Channel = LATEST): Package, packages(filter: PackageFilter): [Package!]! }
  type Mutation { publish(name: String!, version: String!): Package! }
`;

describe("GraphQL documentation", () => {
  it("extracts root operations and generated documents", () => {
    const operations = getGraphQlOperations(schema);
    expect(
      operations.map((operation) => `${operation.kind}:${operation.name}`)
    ).toEqual(["query:package", "query:packages", "mutation:publish"]);
    expect(operations[0].document).toContain(
      "query PackageQuery($name: String!"
    );
    expect(operations[0].variables).toEqual({
      channel: "LATEST",
      name: "string",
    });
  });

  it("loads remote SDL and introspection endpoints", async () => {
    const sdlFetch = vi.fn(async () => new Response(schema));
    await expect(
      loadGraphQlSchemaInput("https://example.com/schema.graphql", {
        fetch: sdlFetch,
      })
    ).resolves.toMatchObject({
      schema: expect.anything(),
      sdl: expect.stringContaining("Package"),
    });

    const { buildSchema, getIntrospectionQuery, graphqlSync } =
      await import("graphql");
    const introspection = graphqlSync({
      schema: buildSchema(schema),
      source: getIntrospectionQuery(),
    });
    const introspectionFetch = vi.fn(async () => Response.json(introspection));
    await expect(
      introspectGraphQlEndpoint("https://example.com/graphql", {
        fetch: introspectionFetch,
      })
    ).resolves.toMatchObject({ getQueryType: expect.any(Function) });
  });

  it("generates deep deterministic operation examples", () => {
    const example = generateGraphQlOperationExample(
      schema,
      "query",
      "package",
      { maxDepth: 4 }
    );
    expect(example?.document).toContain("maintainers");
    expect(example?.document).toContain("email");
    expect(example?.response).toMatchObject({
      data: { package: { maintainers: [{ email: "string" }] } },
    });
  });

  it("persists bounded playground history", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => values.delete(key),
      setItem: (key: string, value: string) => values.set(key, value),
    };
    const history = createGraphQlHistoryStore({ limit: 1, storage });
    history.add({ endpoint: "/graphql", query: "{ package { name } }" });
    history.add({ endpoint: "/graphql", query: "{ packages { name } }" });
    expect(history.entries).toHaveLength(1);
    expect(createGraphQlHistoryStore({ storage }).entries[0].query).toContain(
      "packages"
    );
  });

  it("extracts documented named types", () => {
    expect(getGraphQlTypes(schema)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "object", name: "Package" }),
        expect.objectContaining({ kind: "input", name: "PackageFilter" }),
        expect.objectContaining({ kind: "enum", name: "Channel" }),
      ])
    );
  });

  it("creates operation and type virtual pages", () => {
    const source = createGraphQlSource(schema);
    expect(source.getPage("operations/query-package")?.data.badge).toBe(
      "query"
    );
    expect(source.getPage("types/package")?.data.badge).toBe("object");
  });

  it("executes GraphQL over HTTP with an injectable fetch", async () => {
    const request = vi.fn(
      async () => new Response(JSON.stringify({ data: { package: null } }))
    );
    await expect(
      executeGraphQl(
        "https://api.example.com/graphql",
        { query: "{ package { name } }" },
        { fetch: request }
      )
    ).resolves.toEqual({ data: { package: null } });
    expect(request).toHaveBeenCalledWith(
      "https://api.example.com/graphql",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("implements the reference playground fetcher contract", async () => {
    const request = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: { package: null } }), {
          headers: { "content-type": "application/json" },
          status: 200,
        })
    );
    await expect(
      executeGraphQL(
        {
          headers: { authorization: "Bearer demo" },
          query: "{ package { name } }",
          url: "https://api.example.com/graphql",
        },
        { fetch: request }
      )
    ).resolves.toMatchObject({
      contentType: "application/json",
      status: 200,
      type: "response",
    });
  });

  it("provides cached server, dynamic source, and loader plugin APIs", async () => {
    const loader = vi.fn(async () => schema);
    const server = createGraphQL({ input: { registry: loader } });
    await server.getSchema("registry");
    await server.getSchema("registry");
    expect(loader).toHaveBeenCalledTimes(1);
    expect((await server.staticSource()).pages.length).toBeGreaterThan(3);
    await expect(server.dynamicSource().files()).resolves.toHaveLength(
      (await server.staticSource()).pages.length
    );
    expect(server.loaderPlugin().name).toBe("ngxdocs:graphql");
  });

  it("exposes kind, Angular UI, and translation parity APIs", () => {
    const packageType =
      createGraphQlSource(schema).getPage("types/package")!.source;
    expect(
      getNamedTypeKind(loadGraphQlSchema(schema).getType("Package")!)
    ).toBe("object");
    expect(packageType.attributes.badge).toBe("object");
    expect(createGraphQLPage().name).toBe("GraphQlReference");
    expect(graphqlTranslations().keys).toEqual(
      expect.arrayContaining(["arguments", "query", "run", "variables"])
    );
  });
});
