import { TestBed } from "@angular/core/testing";
import { Callout, Tabs, Tab, TypeTable } from "./primitives";

describe("documentation primitives", () => {
  it("renders callout semantics", async () => {
    await TestBed.configureTestingModule({ imports: [Callout] }).compileComponents();
    const fixture = TestBed.createComponent(Callout);
    fixture.componentRef.setInput("type", "warning");
    fixture.componentRef.setInput("title", "Heads up");
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute("data-type")).toBe("warning");
    expect(fixture.nativeElement.textContent).toContain("Heads up");
  });

  it("exports interactive and tabular primitives", () => {
    expect(Tabs).toBeDefined();
    expect(Tab).toBeDefined();
    expect(TypeTable).toBeDefined();
  });
});
