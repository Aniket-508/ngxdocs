import {
  createDisclosureState,
  createNativeFlexSearchIndex,
  createOgImageElement,
  createRovingFocusState,
  fetchRepositoryMetadata,
  generateOgImageResponse,
  generateOgSvg,
  repositoryFileUrl,
} from "./platform";

describe("core platform parity", () => {
  it("uses a serializable native FlexSearch document", async () => {
    const index = createNativeFlexSearchIndex({ tokenize: "full" });
    index.add({
      content: "Signals and routing",
      id: "intro",
      title: "Angular docs",
      url: "/docs",
    });
    expect(await index.search("signals")).toEqual([
      expect.objectContaining({ id: "intro", url: "/docs" }),
    ]);
    const snapshot = await index.export();
    expect(Object.keys(snapshot.raw).length).toBeGreaterThan(0);
    const restored = createNativeFlexSearchIndex();
    await restored.import(snapshot);
    expect(await restored.search("routing")).toEqual([
      expect.objectContaining({ id: "intro" }),
    ]);
  });

  it("generates cacheable OG images", async () => {
    expect(
      generateOgSvg({ description: "Built with Analog", title: "Angular docs" })
    ).toContain("Angular docs");
    const response = generateOgImageResponse({ title: "Docs" });
    expect(response.headers.get("content-type")).toContain("image/svg+xml");
    await expect(response.text()).resolves.toContain("<svg");
    expect(
      JSON.stringify(
        createOgImageElement({
          description: "Built with Analog",
          path: "example.com/docs",
          title: "Angular docs",
        })
      )
    ).toContain("example.com/docs");
  });

  it("loads repository metadata and creates file links", async () => {
    const request = vi.fn(async () =>
      Response.json({
        default_branch: "dev",
        forks_count: 4,
        html_url: "https://github.com/acme/docs",
        license: { spdx_id: "MIT" },
        open_issues_count: 2,
        stargazers_count: 42,
      })
    );
    await expect(
      fetchRepositoryMetadata("acme/docs", { fetch: request })
    ).resolves.toMatchObject({
      license: "MIT",
      owner: "acme",
      repository: "docs",
      stars: 42,
    });
    expect(
      repositoryFileUrl("acme/docs", "src/page.ts", {
        action: "edit",
        branch: "dev",
      })
    ).toBe("https://github.com/acme/docs/edit/dev/src/page.ts");
  });

  it("provides immutable headless disclosure and roving-focus state", () => {
    expect(createDisclosureState().open().expanded).toBe(true);
    expect(createRovingFocusState(3, 2).move(1).active).toBe(0);
  });
});
