import { TestBed } from "@angular/core/testing";
import { ImageZoom, UI_COMPONENT_INVENTORY, themeNames } from "./advanced";

describe("advanced UI parity", () => {
  it("publishes the complete component and theme inventories", () => {
    expect(UI_COMPONENT_INVENTORY).toEqual(
      expect.arrayContaining([
        "dynamic-code-block",
        "image-zoom",
        "navigation-menu",
        "page-actions",
      ]),
    );
    expect(themeNames).toHaveLength(12);
  });

  it("opens and closes the accessible image zoom", async () => {
    await TestBed.configureTestingModule({ imports: [ImageZoom] }).compileComponents();
    const fixture = TestBed.createComponent(ImageZoom);
    fixture.componentRef.setInput("src", "/image.png");
    fixture.componentRef.setInput("alt", "Architecture");
    fixture.detectChanges();
    (fixture.nativeElement.querySelector("button") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();
    (
      fixture.nativeElement.querySelector('[aria-label="Close image"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });
});
