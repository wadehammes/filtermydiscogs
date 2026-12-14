import { beforeEach, describe, expect, it } from "@jest/globals";
import { DrawerPanelBodyPageObject } from "src/components/DrawerPanelBody/DrawerPanelBody.po";
import { screen } from "test-utils";

let po: DrawerPanelBodyPageObject;

describe("DrawerPanelBody", () => {
  beforeEach(() => {
    po = new DrawerPanelBodyPageObject();
  });

  it("renders panel empty state content inside the body", () => {
    po.renderDrawerPanelBody({
      children: <p>Empty crate copy</p>,
    });

    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
    expect(screen.getByText("Empty crate copy")).toBeInTheDocument();
  });
});
