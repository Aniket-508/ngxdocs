import { TestBed } from "@angular/core/testing";
import { fireEvent, render, screen, waitFor } from "@testing-library/angular";

import { Badge, Prompt, Visibility } from "./blume";

describe("Blume-compatible Angular primitives", () => {
  it("renders semantic badge variants and visibility scopes", async () => {
    await TestBed.configureTestingModule({
      imports: [Badge, Visibility],
    }).compileComponents();
    const badge = TestBed.createComponent(Badge);
    badge.componentRef.setInput("variant", "success");
    badge.detectChanges();
    expect(badge.nativeElement.dataset.variant).toBe("success");

    const visibility = TestBed.createComponent(Visibility);
    visibility.componentRef.setInput("for", "agents");
    visibility.detectChanges();
    expect(visibility.nativeElement.dataset.visibility).toBe("agents");
  });

  it("copies prompt content with user feedback", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await render(Prompt, { inputs: { value: "pnpm create ngxdocs-app" } });
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith("pnpm create ngxdocs-app")
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy()
    );
  });
});
