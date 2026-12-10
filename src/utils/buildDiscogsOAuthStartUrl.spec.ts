import { describe, expect, it } from "@jest/globals";
import { buildDiscogsOAuthStartUrl } from "src/utils/buildDiscogsOAuthStartUrl";

describe("buildDiscogsOAuthStartUrl", () => {
  it("builds the default OAuth start URL", () => {
    expect(buildDiscogsOAuthStartUrl()).toBe("/api/auth/discogs");
  });

  it("includes force and returnTo query params when provided", () => {
    expect(
      buildDiscogsOAuthStartUrl({ force: true, returnTo: "/contact" }),
    ).toBe("/api/auth/discogs?force=1&returnTo=%2Fcontact");
  });
});
