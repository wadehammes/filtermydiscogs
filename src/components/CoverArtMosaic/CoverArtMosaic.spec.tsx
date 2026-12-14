import { beforeEach, describe, expect, it } from "@jest/globals";
import { CoverArtMosaicPageObject } from "src/components/CoverArtMosaic/CoverArtMosaic.po";
import { screen } from "test-utils";

let po: CoverArtMosaicPageObject;

describe("CoverArtMosaic", () => {
  beforeEach(() => {
    po = new CoverArtMosaicPageObject();
  });

  it("exposes the mosaic as an image role", () => {
    po.renderCoverArtMosaic();

    expect(
      screen.getByRole("img", { name: "Cover art mosaic" }),
    ).toBeInTheDocument();
  });
});
