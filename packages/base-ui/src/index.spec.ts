import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";
import { BaseCallout, BaseTabs } from "./index";

describe("base UI", () => {
  it("renders an unstyled semantic callout", async () => {
    await TestBed.configureTestingModule({ imports: [BaseCallout] }).compileComponents();
    const fixture = TestBed.createComponent(BaseCallout);
    fixture.componentRef.setInput("title", "Angular native");
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute("role")).toBe("note");
    expect(fixture.nativeElement.textContent).toContain("Angular native");
  });

  it("provides accessible controlled tabs", async () => {
    await TestBed.configureTestingModule({ imports: [BaseTabs] }).compileComponents();
    const fixture = TestBed.createComponent(BaseTabs);
    fixture.componentRef.setInput("items", [
      { id: "angular", label: "Angular", panel: "Signals" },
      { id: "analog", label: "Analog", panel: "Full stack" },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="tabpanel"]').textContent).toContain(
      "Signals",
    );
    fixture.nativeElement.querySelectorAll("button")[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="tabpanel"]').textContent).toContain(
      "Full stack",
    );
  });
});
