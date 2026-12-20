import { describe, expect, it } from "@jest/globals";
import { LOGIN_FEATURES } from "src/components/Login/loginFeatures.constants";

describe("LOGIN_FEATURES", () => {
  it("uses the light and dark playlist screenshots", () => {
    const playlists = LOGIN_FEATURES.find(
      (feature) => feature.imageBase === "playlist",
    );

    expect(playlists?.imageBase).toBe("playlist");
    expect(playlists?.themeIndependent).toBeUndefined();
  });

  it("uses the light and dark ask screenshots", () => {
    const ask = LOGIN_FEATURES.find((feature) => feature.imageBase === "ask");

    expect(ask?.imageBase).toBe("ask");
    expect(ask?.imageAlt).toBeDefined();
  });
});
