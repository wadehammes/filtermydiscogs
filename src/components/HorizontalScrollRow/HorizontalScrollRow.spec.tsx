import { beforeEach, describe, expect, it } from "@jest/globals";
import classNames from "classnames";
import { HorizontalScrollRow } from "src/components/HorizontalScrollRow/HorizontalScrollRow.component";
import styles from "src/components/HorizontalScrollRow/HorizontalScrollRow.module.css";
import { HorizontalScrollRowPageObject } from "src/components/HorizontalScrollRow/HorizontalScrollRow.po";
import { screen } from "test-utils";

let po: HorizontalScrollRowPageObject;

describe("HorizontalScrollRow", () => {
  beforeEach(() => {
    po = new HorizontalScrollRowPageObject();
  });

  it("renders pill row content", () => {
    po.renderHorizontalScrollRow();
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
  });

  it("enables the end fade when children grow past the scrollport", () => {
    const { rerender } = po.renderHorizontalScrollRow({
      children: <span>2026</span>,
    });
    const wrapper = screen.getByTestId(po.testId);
    const scroll = wrapper.querySelector(`.${styles.scroll}`);

    if (!(scroll instanceof HTMLElement)) {
      throw new Error("Expected scroll surface");
    }

    Object.defineProperty(scroll, "scrollWidth", {
      configurable: true,
      value: 320,
    });
    Object.defineProperty(scroll, "clientWidth", {
      configurable: true,
      value: 120,
    });
    Object.defineProperty(scroll, "scrollLeft", {
      configurable: true,
      value: 0,
      writable: true,
    });

    rerender(
      <HorizontalScrollRow data-testid={po.testId}>
        <span>2026</span>
        <span>2025</span>
        <span>2024</span>
        <span>2020</span>
      </HorizontalScrollRow>,
    );

    const fadeClass = classNames({
      [styles.wrapperScrollOverflow]: supportsScrollTimelineInTests(),
      [styles.wrapperFadeEnd]: !supportsScrollTimelineInTests(),
    });

    expect(wrapper.className).toContain(fadeClass);
  });

  it("exposes a keyboard-focusable scroll region when content overflows", () => {
    const { rerender } = po.renderHorizontalScrollRow({
      children: <span>2026</span>,
    });
    const wrapper = screen.getByTestId(po.testId);
    const scroll = wrapper.querySelector(`.${styles.scroll}`);

    if (!(scroll instanceof HTMLElement)) {
      throw new Error("Expected scroll surface");
    }

    Object.defineProperty(scroll, "scrollWidth", {
      configurable: true,
      value: 320,
    });
    Object.defineProperty(scroll, "clientWidth", {
      configurable: true,
      value: 120,
    });
    Object.defineProperty(scroll, "scrollLeft", {
      configurable: true,
      value: 0,
      writable: true,
    });

    rerender(
      <HorizontalScrollRow data-testid={po.testId}>
        <span>2026</span>
        <span>2025</span>
        <span>2024</span>
        <span>2020</span>
      </HorizontalScrollRow>,
    );

    expect(scroll).toHaveAttribute("tabindex", "0");
    expect(scroll).toHaveAttribute("role", "region");
  });
});

const supportsScrollTimelineInTests = () => {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline", "scroll()")
  );
};
