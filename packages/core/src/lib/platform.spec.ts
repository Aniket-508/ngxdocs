import {
  createDisclosureState,
  createNativeFlexSearchIndex,
  createRovingFocusState,
  fetchRepositoryMetadata,
  generateOgImageResponse,
  generateOgSvg,
  repositoryFileUrl,
} from "./platform";

describe("core platform parity", () => {
  it("uses a serializable native FlexSearch document", async () => {
    const index = createNativeFlexSearchIndex({ tokenize: "full" });
    index.add({ id: "intro", title: "Angular docs", content: "Signals and routing", url: "/docs" });
    expect(await index.search("signals")).toEqual([
      expect.objectContaining({ id: "intro", url: "/docs" }),
    ]);
    const snapshot = await index.export();
    expect(Object.keys(snapshot.raw).length).toBeGreaterThan(0);
    const restored = createNativeFlexSearchIndex();
    await restored.import(snapshot);
    expect(await restored.search("routing")).toEqual([expect.objectContaining({ id: "intro" })]);
  });

  it("generates cacheable OG images", async () => {
    expect(generateOgSvg({ title: "Angular docs", description: "Built with Analog" })).toContain(
      "Angular docs",
    );
    const response = generateOgImageResponse({ title: "Docs" });
    expect(response.headers.get("content-type")).toContain("image/svg+xml");
    await expect(response.text()).resolves.toContain("<svg");
  });

  it("loads repository metadata and creates file links", async () => {
    const request = vi.fn(async () =>
      Response.json({
        html_url: "https://github.com/acme/docs",
        default_branch: "dev",
        stargazers_count: 42,
        forks_count: 4,
        open_issues_count: 2,
        license: { spdx_id: "MIT" },
      }),
    );
    await expect(fetchRepositoryMetadata("acme/docs", { fetch: request })).resolves.toMatchObject({
      owner: "acme",
      repository: "docs",
      stars: 42,
      license: "MIT",
    });
    expect(repositoryFileUrl("acme/docs", "src/page.ts", { branch: "dev", action: "edit" })).toBe(
      "https://github.com/acme/docs/edit/dev/src/page.ts",
    );
  });

  it("provides immutable headless disclosure and roving-focus state", () => {
    expect(createDisclosureState().open().expanded).toBe(true);
    expect(createRovingFocusState(3, 2).move(1).active).toBe(0);
  });
});
