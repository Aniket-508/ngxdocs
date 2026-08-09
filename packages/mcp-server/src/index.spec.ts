import { loadNgxdocsManifest, searchNgxdocsManifest } from "./index";
import type { NgxdocsManifest } from "./index";

const manifest: NgxdocsManifest = {
  docs: [
    {
      description: "Configure an Analog application.",
      title: "Angular setup",
      url: "https://docs.example.com/docs/setup",
    },
    { title: "Deployment", url: "https://docs.example.com/docs/deployment" },
  ],
  name: "Example docs",
  navigation: [
    { title: "Angular setup", url: "https://docs.example.com/docs/setup" },
  ],
  url: "https://docs.example.com",
};

describe("@ngxdocs/mcp-server", () => {
  it("loads the standard agent readability manifest", async () => {
    const fetcher = vi.fn(async () => Response.json(manifest));
    await expect(
      loadNgxdocsManifest({
        baseUrl: "https://docs.example.com",
        fetch: fetcher,
      })
    ).resolves.toEqual(manifest);
    expect(fetcher).toHaveBeenCalledWith(
      "https://docs.example.com/agent-readability.json"
    );
  });

  it("searches titles and descriptions case-insensitively", () => {
    expect(searchNgxdocsManifest(manifest, "analog")).toHaveLength(1);
    expect(searchNgxdocsManifest(manifest, "deployment")[0]?.title).toBe(
      "Deployment"
    );
  });
});
