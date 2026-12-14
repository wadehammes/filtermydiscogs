import { describe, expect, it } from "@jest/globals";
import {
  getVisibleMobileMainNavItems,
  MOBILE_MAIN_NAV_ITEMS,
} from "src/components/StickyHeaderBar/mobileMainNavItems";

describe("getVisibleMobileMainNavItems", () => {
  it("when all visibility flags are true, returns every main nav item", () => {
    expect(
      getVisibleMobileMainNavItems({
        showDashboard: true,
        showReleases: true,
        showCrates: true,
        showMosaic: true,
      }),
    ).toEqual([...MOBILE_MAIN_NAV_ITEMS]);
  });

  it("when mosaic is hidden, omits the mosaic item", () => {
    const items = getVisibleMobileMainNavItems({
      showDashboard: true,
      showReleases: true,
      showCrates: true,
      showMosaic: false,
    });

    expect(items.map((item) => item.page)).toEqual([
      "dashboard",
      "releases",
      "crates",
    ]);
  });

  it("when only releases are shown, returns the collection item alone", () => {
    const items = getVisibleMobileMainNavItems({
      showDashboard: false,
      showReleases: true,
      showCrates: false,
      showMosaic: false,
    });

    expect(items).toHaveLength(1);
    expect(items[0]?.page).toBe("releases");
    expect(items[0]?.href).toBe("/collection");
  });
});
