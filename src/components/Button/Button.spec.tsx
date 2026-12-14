import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import styles from "src/components/Button/Button.module.css";
import { ButtonPageObject } from "src/components/Button/Button.po";
import { screen } from "test-utils";

let po: ButtonPageObject;

const variantClassCases: Array<{
  variant:
    | "primary"
    | "secondary"
    | "danger"
    | "ghost"
    | "success"
    | "outlinePrimary";
  expectedClass: string;
}> = [
  { variant: "primary", expectedClass: styles.primary },
  { variant: "secondary", expectedClass: styles.secondary },
  { variant: "danger", expectedClass: styles.danger },
  { variant: "ghost", expectedClass: styles.ghost },
];

const sizeClassCases: Array<{
  size: "sm" | "md" | "lg";
  expectedClass: string;
}> = [
  { size: "sm", expectedClass: styles.sm },
  { size: "md", expectedClass: styles.md },
  { size: "lg", expectedClass: styles.lg },
];

describe("Button", () => {
  beforeEach(() => {
    po = new ButtonPageObject();
  });

  it("renders children as an accessible button", () => {
    po.renderButton();
    expect(
      screen.getByRole("button", { name: "Click me" }),
    ).toBeInTheDocument();
  });

  it.each(variantClassCases)(
    "applies $variant variant classes",
    ({ variant, expectedClass }) => {
      const { container } = po.renderButton({ variant });
      const button = container.querySelector("button");
      expect(button?.className).toContain(expectedClass);
    },
  );

  it.each(sizeClassCases)(
    "applies $size size classes",
    ({ size, expectedClass }) => {
      const { container } = po.renderButton({ size });
      const button = container.querySelector("button");
      expect(button?.className).toContain(expectedClass);
    },
  );

  it("applies secondary and medium size by default", () => {
    const { container } = po.renderButton();
    const button = container.querySelector("button");
    expect(button?.className).toContain(styles.secondary);
    expect(button?.className).toContain(styles.md);
  });

  it("applies custom className", () => {
    const { container } = po.renderButton({ className: "custom-class" });
    expect(container.firstChild).toHaveClass("custom-class");
  });

  it("calls onClick when clicked", async () => {
    const handleClick = jest.fn();
    const user = userEvent.setup();

    po.renderButton({ onClick: handleClick });

    await user.click(screen.getByRole("button"));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("calls onPress when clicked", async () => {
    const handlePress = jest.fn();
    const user = userEvent.setup();

    po.renderButton({ onPress: handlePress });

    await user.click(screen.getByRole("button"));

    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it("prefers onPress over onClick", async () => {
    const handlePress = jest.fn();
    const handleClick = jest.fn();
    const user = userEvent.setup();

    po.renderButton({ onPress: handlePress, onClick: handleClick });

    await user.click(screen.getByRole("button"));

    expect(handlePress).toHaveBeenCalledTimes(1);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it("disables button when disabled prop is true", () => {
    po.renderButton({ disabled: true });
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("does not call onClick when disabled", async () => {
    const handleClick = jest.fn();
    const user = userEvent.setup();

    po.renderButton({ onClick: handleClick, disabled: true });

    await user.click(screen.getByRole("button"));

    expect(handleClick).not.toHaveBeenCalled();
  });

  it("applies aria-label", () => {
    po.renderButton({ "aria-label": "Custom label" });
    expect(
      screen.getByRole("button", { name: "Custom label" }),
    ).toBeInTheDocument();
  });

  it("applies aria-labelledby", () => {
    po.renderButtonWithLabelledBy();
    expect(screen.getByRole("button")).toHaveAttribute(
      "aria-labelledby",
      "label",
    );
  });

  it("forwards ref to the native button element", () => {
    const buttonRef = { current: null as HTMLButtonElement | null };

    po.renderButton({ ref: buttonRef });

    expect(buttonRef.current).toBe(screen.getByTestId("fmdButton"));
  });
});
