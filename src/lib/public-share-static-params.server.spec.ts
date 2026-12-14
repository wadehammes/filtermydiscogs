import { describe, expect, it, jest } from "@jest/globals";
import { buildPublicShareIdStaticParams } from "src/lib/public-share-static-params.server";

describe("buildPublicShareIdStaticParams", () => {
  it("maps loaded public share ids into generateStaticParams shape", async () => {
    const loadIds = jest.fn<(limit: number) => Promise<readonly string[]>>();
    loadIds.mockResolvedValue(["crate-a", "crate-b"]);

    await expect(buildPublicShareIdStaticParams(loadIds, 25)).resolves.toEqual([
      { id: "crate-a" },
      { id: "crate-b" },
    ]);
    expect(loadIds).toHaveBeenCalledWith(25);
  });
});
