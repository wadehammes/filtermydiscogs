import { describe, expect, it } from "@jest/globals";
import { toSupportProjectToastApiFields } from "src/types/supportProjectToastApi.types";

describe("toSupportProjectToastApiFields", () => {
  it("when the toast is not shown, returns an empty object", () => {
    expect(
      toSupportProjectToastApiFields({ showSupportProjectToast: false }),
    ).toEqual({});
  });

  it("when the toast is shown, returns API spread fields", () => {
    expect(
      toSupportProjectToastApiFields({
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPlaylist",
      }),
    ).toEqual({
      showSupportProjectToast: true,
      supportProjectToastContext: "firstPlaylist",
    });
  });
});
