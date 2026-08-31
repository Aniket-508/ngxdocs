import { describe, expect, it } from "vitest";

import {
  applyVersionCatalog,
  getCatalogVersion,
  versionCatalog,
} from "./index";

describe("create-ngxdocs-versions", () => {
  it("keeps Analog, Angular, and Ngxdocs template versions in one catalog", () => {
    expect(getCatalogVersion("@angular/core")).toBe("^22.0.0");
    expect(versionCatalog["@analogjs/platform"]).toBe("^2.6.0");
    expect(
      applyVersionCatalog({ "ngxdocs-ui": "latest", unknown: "1.0.0" })
    ).toEqual({
      "ngxdocs-ui": "^0.1.0",
      unknown: "1.0.0",
    });
  });
});
