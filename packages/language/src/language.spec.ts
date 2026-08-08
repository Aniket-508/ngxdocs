import {
  createLanguageRuntime,
  primitiveTranslationKeys,
  toDocsLocale,
  translate,
  translationKeys,
  zhCN,
  zhTW,
} from "./index";

describe("language packs", () => {
  it("keeps every preset structurally complete", () => {
    for (const preset of [zhCN(), zhTW()]) {
      expect(Object.keys(preset.messages).sort()).toEqual([...translationKeys].sort());
    }
  });

  it("maps presets to docs locales", () => {
    expect(toDocsLocale(zhCN())).toEqual({ code: "zh-cn", label: "简体中文" });
  });

  it("translates known keys", () => {
    expect(translate(zhTW(), "search")).toBe("搜尋");
    expect(translate(zhCN(), "requestBody")).toBe("请求主体");
  });

  it("covers cross-package messages and every UI primitive", () => {
    expect(translationKeys.length).toBeGreaterThan(80);
    expect(Object.keys(primitiveTranslationKeys)).toEqual(
      expect.arrayContaining(["image-zoom", "page-actions", "type-table", "navigation-menu"]),
    );
    expect(createLanguageRuntime(zhCN()).messagesFor("image-zoom")).toEqual({
      openImage: "打开图片",
      closeImage: "关闭图片",
    });
  });

  it("publishes the exact Fumadocs-compatible locale entrypoint shapes", async () => {
    const [{ zhCN: compatibleCN }, { zhTW: compatibleTW }] = await Promise.all([
      import("../zh-cn/src/index"),
      import("../zh-tw/src/index"),
    ]);
    expect(compatibleCN()).toMatchObject({
      name: "zh-CN",
      value: {
        displayName: "简体中文",
        "Search(search dialog)": "搜索",
        "Request Body(operation page)": "请求主体",
      },
    });
    expect(compatibleTW()).toMatchObject({
      name: "zh-TW",
      value: {
        displayName: "繁體中文",
        "Search(search dialog)": "搜尋",
        "Request Body(operation page)": "請求主體",
      },
    });
  });
});
