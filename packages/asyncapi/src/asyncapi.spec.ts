import { asyncapiTranslations } from "../i18n/src/index";
import { createAsyncAPI } from "../server/src/index";
import { createAsyncAPIPage } from "../ui/src/index";
import {
  createAsyncApiSource,
  generateAsyncApiFiles,
  generateFilesOnly,
  getAsyncApiBindings,
  getAsyncApiOperations,
  loadAsyncApiDocument,
  mergeAsyncApiTraits,
  resolveAsyncApiServerUrl,
} from "./index";
import type { AsyncApiDocument } from "./index";

const document: AsyncApiDocument = {
  asyncapi: "3.0.0",
  channels: {
    userEvents: {
      address: "users/{userId}",
      messages: { changed: { $ref: "#/components/messages/UserChanged" } },
    },
  },
  components: {
    messages: {
      UserChanged: {
        name: "UserChanged",
        payload: { properties: { id: { type: "string" } }, type: "object" },
      },
    },
  },
  info: { title: "Events", version: "1.0.0" },
  operations: {
    receiveUserChanges: {
      action: "receive",
      channel: { $ref: "#/channels/userEvents" },
      summary: "Receive user changes",
    },
  },
  servers: {
    production: {
      host: "{tenant}.events.example.com",
      protocol: "wss",
      variables: { tenant: { default: "demo" } },
    },
  },
};

describe("AsyncAPI", () => {
  it("resolves v3 channels and messages", () => {
    expect(getAsyncApiOperations(document)).toEqual([
      expect.objectContaining({
        action: "receive",
        address: "users/{userId}",
        channelId: "userEvents",
        id: "receiveUserChanges",
        messages: [expect.objectContaining({ name: "UserChanged" })],
      }),
    ]);
  });

  it("loads YAML and generates Markdown files", async () => {
    const loaded = await loadAsyncApiDocument(
      `asyncapi: 3.0.0\ninfo:\n  title: Events\n  version: 1\n`
    );
    expect(loaded.info.title).toBe("Events");
    expect(
      generateAsyncApiFiles(document, { includeMeta: true }).map(
        (file) => file.path
      )
    ).toEqual(["index.md", "receive-user-changes.md", "meta.json"]);
  });

  it("merges traits without overriding explicit values and normalizes every binding", () => {
    expect(
      mergeAsyncApiTraits(
        { headers: { explicit: true }, summary: "Explicit" },
        [{ headers: { inherited: true }, summary: "Trait" }]
      )
    ).toEqual({
      headers: { explicit: true, inherited: true },
      summary: "Explicit",
    });
    expect(
      getAsyncApiBindings({
        kafka: { bindingVersion: "0.5.0", groupId: "users" },
      })
    ).toEqual([
      {
        protocol: "kafka",
        values: [{ name: "groupId", value: "users" }],
        version: "0.5.0",
      },
    ]);
  });

  it("applies operation and message traits with correlation IDs", () => {
    const withTraits: AsyncApiDocument = {
      ...document,
      operations: {
        receiveUserChanges: {
          ...document.operations!.receiveUserChanges,
          messages: [
            {
              correlationId: { location: "$message.header#/correlationId" },
              name: "Changed",
              traits: [{ contentType: "application/json" }],
            },
          ],
          traits: [{ description: "Inherited operation" }],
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
      "wss://demo.events.example.com"
    );
  });

  it("creates virtual documentation sources", () => {
    const source = createAsyncApiSource(document);
    expect(source.getPage(["receive-user-changes"])?.data.badge).toBe(
      "receive"
    );
  });

  it("supports AsyncAPI 2 publish and subscribe operations", () => {
    const legacy: AsyncApiDocument = {
      asyncapi: "2.6.0",
      channels: {
        orders: {
          publish: { message: { name: "Order" }, operationId: "publishOrder" },
          subscribe: { message: { name: "Order" }, operationId: "readOrder" },
        },
      },
      info: { title: "Legacy", version: "1" },
    };
    expect(
      getAsyncApiOperations(legacy).map((operation) => operation.action)
    ).toEqual(["send", "receive"]);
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
      server.preloadAsyncAPIPage({
        data: { _asyncapi: { preload: ["events"] } },
      })
    ).resolves.toMatchObject({ preloaded: { docs: { events: document } } });
  });

  it("generates reference-compatible files and metadata from a server", async () => {
    const server = createAsyncAPI({ input: { events: document } });
    const beforeWrite = vi.fn();
    const files = await generateFilesOnly({
      beforeWrite,
      input: server,
      meta: true,
    });
    expect(files.map((file) => file.path)).toEqual([
      "receive-user-changes.md",
      "meta.json",
    ]);
    expect(beforeWrite).toHaveBeenCalledOnce();
  });

  it("exposes Angular UI and translation secondaries", () => {
    expect(createAsyncAPIPage().name).toBe("AsyncApiReference");
    expect(asyncapiTranslations().keys).toEqual(
      expect.arrayContaining(["bindings", "messages", "payload", "send"])
    );
  });
});
