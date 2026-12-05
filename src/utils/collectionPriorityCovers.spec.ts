import { describe, expect, it } from "@jest/globals";
import { resolveCollectionPriorityCoverCount } from "src/utils/collectionPriorityCovers";

describe("resolveCollectionPriorityCoverCount", () => {
  it("prioritizes the first three covers on a mobile release card", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: true,
        releaseCount: 8,
        viewportWidthPx: 390,
        sidebarOpen: false,
      }),
    ).toBe(3);
  });

  it("does not prioritize more mobile covers than the list has", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: true,
        releaseCount: 2,
        viewportWidthPx: 390,
        sidebarOpen: false,
      }),
    ).toBe(2);
  });

  it("prioritizes two desktop rows when the side panel is closed", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: false,
        releaseCount: 24,
        viewportWidthPx: 1280,
        sidebarOpen: false,
      }),
    ).toBe(8);
  });

  it("prioritizes two narrower desktop rows when the side panel is open", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: false,
        releaseCount: 24,
        viewportWidthPx: 1280,
        sidebarOpen: true,
      }),
    ).toBe(4);
  });

  it("keeps tablet width when the drawer is open below the desktop breakpoint", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: false,
        releaseCount: 12,
        viewportWidthPx: 900,
        sidebarOpen: true,
      }),
    ).toBe(4);
  });

  it("uses a single desktop column when the side panel leaves the grid narrow", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: false,
        releaseCount: 10,
        viewportWidthPx: 1024,
        sidebarOpen: true,
      }),
    ).toBe(2);
  });

  it("returns zero when the grid is empty", () => {
    expect(
      resolveCollectionPriorityCoverCount({
        isMobile: false,
        releaseCount: 0,
        viewportWidthPx: 1280,
        sidebarOpen: false,
      }),
    ).toBe(0);
  });
});
