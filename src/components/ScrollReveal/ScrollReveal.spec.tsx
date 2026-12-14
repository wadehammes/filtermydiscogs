import { beforeEach, describe, expect, it } from "@jest/globals";
import { ScrollRevealPageObject } from "src/components/ScrollReveal/ScrollReveal.po";
import { screen } from "test-utils";

let po: ScrollRevealPageObject;

describe("ScrollReveal", () => {
  beforeEach(() => {
    po = new ScrollRevealPageObject();
  });

  it("renders child content inside the reveal wrapper", () => {
    po.renderScrollReveal();

    expect(screen.getByText("Scroll reveal")).toBeInTheDocument();
  });
});
