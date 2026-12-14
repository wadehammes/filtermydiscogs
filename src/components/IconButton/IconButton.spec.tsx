import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { IconButtonPageObject } from "src/components/IconButton/IconButton.po";
import iconButtonStyles from "src/styles/modules/icon-button.module.css";
import { screen } from "test-utils";
import { iconButtonClasses, iconButtonIconClasses } from "./iconButtonClasses";

let po: IconButtonPageObject;

describe("IconButton", () => {
  beforeEach(() => {
    po = new IconButtonPageObject();
  });

  it("when pressed, calls the button click handler", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();

    po.renderIconButton({ onClick });

    await user.click(screen.getByRole("button", { name: "Test icon button" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    { variant: "close" as const, expectedClass: iconButtonClasses("close") },
    { variant: "plus" as const, expectedClass: iconButtonClasses("plus") },
  ])(
    "composes $variant variant hover classes on the trigger",
    ({ variant, expectedClass }) => {
      po.renderIconButton({ variant, children: <svg aria-hidden /> });

      expect(screen.getByTestId(po.testId).className).toContain(expectedClass);
    },
  );

  it("renders close variant with shared icon child classes", () => {
    po.renderIconButton({ variant: "close" });

    const button = screen.getByTestId(po.testId);

    expect(button.className).toContain(iconButtonClasses("close"));
    expect(button.firstElementChild?.className).toContain(
      iconButtonIconClasses(),
    );
  });

  it("composes default scale hover on the trigger", () => {
    po.renderIconButton({ children: <svg aria-hidden /> });

    expect(screen.getByTestId(po.testId).className).toContain(
      iconButtonStyles.variantdefault,
    );
  });

  it("omits hover motion for skip variant", () => {
    po.renderIconButton({ variant: "skip", children: <svg aria-hidden /> });

    const button = screen.getByTestId(po.testId);

    expect(iconButtonClasses("skip")).toBe("");
    expect(button.className).not.toContain(iconButtonStyles.variantdefault);
  });

  it("applies iconOnly reset layout for icon-only triggers", () => {
    po.renderIconButton({ children: <svg aria-hidden /> });

    const button = screen.getByTestId(po.testId);

    expect(button.className).toContain(iconButtonStyles.iconOnly);
    expect(button.className).not.toContain(iconButtonStyles.labeled);
  });

  it("applies labeled flex layout when icon shares a row with text", () => {
    po.renderIconButton({ label: "Views", children: <svg aria-hidden /> });

    const button = screen.getByTestId(po.testId);

    expect(button.className).toContain(iconButtonStyles.labeled);
    expect(button.className).not.toContain(iconButtonStyles.iconOnly);
    expect(button.children[0]).toHaveAttribute("aria-hidden", "true");
    expect(button.children[1]).toHaveTextContent("Views");
  });
});
