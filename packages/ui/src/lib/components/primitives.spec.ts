import { TestBed } from "@angular/core/testing";

import { Callout, Tab, Tabs, TypeTable } from "./primitives";

describe("documentation primitives", () => {
  it("renders callout semantics", async () => {
    await TestBed.configureTestingModule({
      imports: [Callout],
    }).compileComponents();
    const fixture = TestBed.createComponent(Callout);
    fixture.componentRef.setInput("type", "warning");
    fixture.componentRef.setInput("title", "Heads up");
    fixture.detectChanges();
    expect(fixture.nativeElement.dataset.type).toBe("warning");
    expect(fixture.nativeElement.textContent).toContain("Heads up");
    expect(
      fixture.nativeElement.querySelector(".ngxdocs-callout-title")?.tagName
    ).toBe("P");
  });

  it("exports interactive and tabular primitives", () => {
    expect(Tabs).toBeDefined();
    expect(Tab).toBeDefined();
    expect(TypeTable).toBeDefined();
  });
});
