import {
  createAsyncApiSource,
  generateFilesOnly,
  generateAsyncApiFiles,
  getAsyncApiBindings,
  getAsyncApiOperations,
  loadAsyncApiDocument,
  mergeAsyncApiTraits,
  resolveAsyncApiServerUrl,
  type AsyncApiDocument,
} from "./index";
import { asyncapiTranslations } from "../i18n/src/index";
import { createAsyncAPI } from "../server/src/index";
import { createAsyncAPIPage } from "../ui/src/index";

const document: AsyncApiDocument = {
  asyncapi: "3.0.0",
  info: { title: "Events", version: "1.0.0" },
  servers: {
    production: {
      host: "{tenant}.events.example.com",
      protocol: "wss",
      variables: { tenant: { default: "demo" } },
    },
  },
  channels: {
    userEvents: {
      address: "users/{userId}",
      messages: { changed: { $ref: "#/components/messages/UserChanged" } },
    },
  },
  operations: {
    receiveUserChanges: {
      action: "receive",
      channel: { $ref: "#/channels/userEvents" },
      summary: "Receive user changes",
    },
  },
  components: {
    messages: {
      UserChanged: {
        name: "UserChanged",
        payload: { type: "object", properties: { id: { type: "string" } } },
      },
    },
  },
};

describe("AsyncAPI", () => {
  it("resolves v3 channels and messages", () => {
    expect(getAsyncApiOperations(document)).toEqual([
      expect.objectContaining({
        id: "receiveUserChanges",
        action: "receive",
        channelId: "userEvents",
        address: "users/{userId}",
        messages: [expect.objectContaining({ name: "UserChanged" })],
      }),
    ]);
  });

  it("loads YAML and generates Markdown files", async () => {
    const loaded = await loadAsyncApiDocument(
      `asyncapi: 3.0.0\ninfo:\n  title: Events\n  version: 1\n`,
    );
    expect(loaded.info.title).toBe("Events");
    expect(generateAsyncApiFiles(document, { includeMeta: true }).map((file) => file.path)).toEqual(
      ["index.md", "receive-user-changes.md", "meta.json"],
    );
  });

  it("merges traits without overriding explicit values and normalizes every binding", () => {
    expect(
      mergeAsyncApiTraits({ summary: "Explicit", headers: { explicit: true } }, [
        { summary: "Trait", headers: { inherited: true } },
      ]),
    ).toEqual({ summary: "Explicit", headers: { explicit: true, inherited: true } });
    expect(getAsyncApiBindings({ kafka: { bindingVersion: "0.5.0", groupId: "users" } })).toEqual([
      { protocol: "kafka", version: "0.5.0", values: [{ name: "groupId", value: "users" }] },
    ]);
  });

  it("applies operation and message traits with correlation IDs", () => {
    const withTraits: AsyncApiDocument = {
      ...document,
      operations: {
        receiveUserChanges: {
          ...document.operations!.receiveUserChanges,
          traits: [{ description: "Inherited operation" }],
          messages: [
            {
              name: "Changed",
              traits: [{ contentType: "application/json" }],
              correlationId: { location: "$message.header#/correlationId" },
            },
          ],
        },
      },
    };
    expect(getAsyncApiOperations(withTraits)[0]).toMatchObject({
      description: "Inherited operation",
      messages: [
        {
          contentType: "application/json",
          correlationId: { location: "$message.header#/correlationId" },
        },
      ],
    });
  });

  it("resolves server variables", () => {
    expect(resolveAsyncApiServerUrl(document.servers!.production)).toBe(
      "wss://demo.events.example.com",
    );
  });

  it("creates virtual documentation sources", () => {
    const source = createAsyncApiSource(document);
    expect(source.getPage(["receive-user-changes"])?.data.badge).toBe("receive");
  });

  it("supports AsyncAPI 2 publish and subscribe operations", () => {
    const legacy: AsyncApiDocument = {
      asyncapi: "2.6.0",
      info: { title: "Legacy", version: "1" },
      channels: {
        orders: {
          publish: { operationId: "publishOrder", message: { name: "Order" } },
          subscribe: { operationId: "readOrder", message: { name: "Order" } },
        },
      },
    };
    expect(getAsyncApiOperations(legacy).map((operation) => operation.action)).toEqual([
      "send",
      "receive",
    ]);
  });

  it("provides the reference-compatible cached server and source APIs", async () => {
    const loader = vi.fn(async () => document);
    const server = createAsyncAPI({ input: { events: loader } });
    await server.getSchema("events");
    await server.getSchema("events");
    expect(loader).toHaveBeenCalledTimes(1);
    expect((await server.staticSource()).pages[0].data.badge).toBe("receive");
    await expect(server.dynamicSource().files()).resolves.toHaveLength(1);
    expect(server.loaderPlugin().name).toBe("ngxdocs:asyncapi");
    await expect(
      server.preloadAsyncAPIPage({ data: { _asyncapi: { preload: ["events"] } } }),
    ).resolves.toMatchObject({ preloaded: { docs: { events: document } } });
  });

  it("generates reference-compatible files and metadata from a server", async () => {
    const server = createAsyncAPI({ input: { events: document } });
    const beforeWrite = vi.fn();
    const files = await generateFilesOnly({ input: server, meta: true, beforeWrite });
    expect(files.map((file) => file.path)).toEqual(["receive-user-changes.md", "meta.json"]);
    expect(beforeWrite).toHaveBeenCalledOnce();
  });

  it("exposes Angular UI and translation secondaries", () => {
    expect(createAsyncAPIPage().name).toBe("AsyncApiReference");
    expect(asyncapiTranslations().keys).toEqual(
      expect.arrayContaining(["bindings", "messages", "payload", "send"]),
    );
  });
});
