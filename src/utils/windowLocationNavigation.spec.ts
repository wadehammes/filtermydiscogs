import { describe, expect, it } from "@jest/globals";
import { setWindowLocation } from "src/tests/mocks/mockWindowLocation";
import {
  reloadWindowLocation,
  replaceWindowLocation,
} from "src/utils/windowLocationNavigation";

describe("windowLocationNavigation", () => {
  it("replaceWindowLocation invokes location.replace without throwing", () => {
    setWindowLocation("http://localhost/start");

    expect(() =>
      replaceWindowLocation("http://localhost/collection?fmd_dr=1"),
    ).not.toThrow();
  });

  it("reloadWindowLocation invokes location.reload without throwing", () => {
    expect(() => reloadWindowLocation()).not.toThrow();
  });
});
