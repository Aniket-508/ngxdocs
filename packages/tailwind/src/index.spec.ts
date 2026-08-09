import { describe, expect, it } from "vitest";

import { createNgxdocsThemeCss, ngxdocsTypographyTokens } from "./index";

describe("ngxdocs Tailwind theme", () => {
  it("emits overridable semantic variables", () => {
    expect(createNgxdocsThemeCss({ link: "rebeccapurple" })).toContain(
      "--ngxdocs-link: rebeccapurple"
    );
    expect(ngxdocsTypographyTokens.body).toBe("var(--fg)");
  });
});
