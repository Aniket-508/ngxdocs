import { TestBed } from "@angular/core/testing";
import { fireEvent, render, screen, waitFor } from "@testing-library/angular";

import {
  ImageZoom,
  PageActions,
  UI_COMPONENT_INVENTORY,
  themeNames,
} from "./advanced";

describe("advanced UI parity", () => {
  it("publishes the complete component and theme inventories", () => {
    expect(UI_COMPONENT_INVENTORY).toEqual(
      expect.arrayContaining([
        "dynamic-code-block",
        "image-zoom",
        "navigation-menu",
        "page-actions",
      ])
    );
    expect(themeNames).toHaveLength(12);
  });

  it("opens and closes the accessible image zoom", async () => {
    await TestBed.configureTestingModule({
      imports: [ImageZoom],
    }).compileComponents();
    const fixture = TestBed.createComponent(ImageZoom);
    fixture.componentRef.setInput("src", "/image.png");
    fixture.componentRef.setInput("alt", "Architecture");
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector("button") as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();
    (
      fixture.nativeElement.querySelector(
        '[aria-label="Close image"]'
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it("keeps copy outside the page-action menu and groups chat targets", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    await render(PageActions, {
      inputs: {
        exportUrl: "/llms.txt",
        markdownUrl: "/docs/page.md",
        mcpUrl: "/mcp",
        page: "# Angular documentation",
        pageUrl: "/docs/page",
      },
    });

    expect(screen.getAllByText("Copy Page")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Copy Page" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith("# Angular documentation")
    );

    fireEvent.click(screen.getByRole("button", { name: "Open page actions" }));
    const menuItems = screen.getAllByRole("menuitem");
    expect(menuItems[0]?.textContent).toContain("View as Markdown");
    expect(screen.queryByRole("menuitem", { name: "Copy Page" })).toBeNull();
    expect(screen.queryByText("Ask AI")).toBeNull();
    expect(screen.queryByText("Open in v0")).toBeNull();
    expect(document.querySelector('[role="separator"]')).toBeNull();

    const openInChat = screen.getByRole("menuitem", { name: "Open in Chat" });
    fireEvent.click(openInChat);
    expect(
      await screen.findByRole("menuitem", { name: "Open in v0" })
    ).toBeTruthy();
  });
});
