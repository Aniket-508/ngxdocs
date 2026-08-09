import { fireEvent, render, screen } from "@testing-library/angular";
import { describe, expect, it } from "vitest";

import { BaseCallout, BaseTabs } from "./index";

describe("base UI", () => {
  it("renders an unstyled semantic callout", async () => {
    await render(BaseCallout, { inputs: { title: "Angular native" } });
    expect(screen.getByRole("note").textContent).toContain("Angular native");
  });

  it("provides accessible controlled tabs", async () => {
    await render(BaseTabs, {
      inputs: {
        items: [
          { id: "angular", label: "Angular", panel: "Signals" },
          { id: "analog", label: "Analog", panel: "Full stack" },
        ],
      },
    });

    expect(screen.getByRole("tabpanel").textContent).toContain("Signals");
    fireEvent.click(screen.getByRole("tab", { name: "Analog" }));
    expect(screen.getByRole("tabpanel").textContent).toContain("Full stack");
  });
});
