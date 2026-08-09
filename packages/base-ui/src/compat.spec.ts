import { TestBed } from "@angular/core/testing";
import type { DocsPage } from "ngxdocs-core";
import { describe, expect, it, vi } from "vitest";

import {
  BaseBanner,
  BaseSearchDialog,
  createCopyButtonState,
  createFooterItems,
  createScrollTopState,
} from "./compat";

describe("base UI compatibility components", () => {
  it("renders and dismisses an accessible banner", async () => {
    await TestBed.configureTestingModule({
      imports: [BaseBanner],
    }).compileComponents();
    const fixture = TestBed.createComponent(BaseBanner);
    fixture.componentRef.setInput("dismissible", true);
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute("role")).toBe("status");
    fixture.nativeElement.querySelector("button").click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("button")).toBeNull();
  });

  it("renders a provider-neutral search result list", async () => {
    await TestBed.configureTestingModule({
      imports: [BaseSearchDialog],
    }).compileComponents();
    const fixture = TestBed.createComponent(BaseSearchDialog);
    fixture.componentRef.setInput("results", [
      {
        excerpt: "Get started",
        page: { href: "/docs/start", slug: "start", title: "Start" },
        score: 10,
      },
    ]);
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('[role="listbox"] a')
        .getAttribute("href")
    ).toBe("/docs/start");
  });

  it("exposes testable copy state without requiring the browser clipboard", async () => {
    const write = vi.fn(async () => {});
    const state = createCopyButtonState("pnpm add @ngxdocs/base-ui", write);
    await state.copy();
    expect(write).toHaveBeenCalledWith("pnpm add @ngxdocs/base-ui");
    expect(state.copied()).toBe(true);
    state.reset();
    expect(state.copied()).toBe(false);
  });

  it("computes footer neighbours and scroll-top state", () => {
    const pages = [
      { slug: "one", title: "One" },
      { slug: "two", title: "Two" },
      { slug: "three", title: "Three" },
    ] as DocsPage[];
    expect(createFooterItems(pages, "two")).toEqual({
      next: pages[2],
      previous: pages[0],
    });
    const scroll = createScrollTopState();
    scroll.update(24);
    expect(scroll.isTop()).toBe(false);
  });
});
