import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act } from "@testing-library/react";
import { createRef } from "react";
import { TickerNumber } from "src/components/ScrollReveal/ScrollReveal.component";
import { ScrollRevealPageObject } from "src/components/ScrollReveal/ScrollReveal.po";
import scrollRevealStyles from "src/styles/modules/scroll-reveal.module.css";
import { setupIntersectionObserverMock } from "src/tests/mocks/mockIntersectionObserver.mock";
import { screen, waitFor } from "test-utils";

jest.mock(
  "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook",
  () => ({
    usePlaybackPageScrollElement: () => null,
  }),
);

type MatchMediaListener = () => void;

const reducedMotionListeners: MatchMediaListener[] = [];
let prefersReducedMotionMatches = false;

const createMatchMediaResult = (query: string) => {
  if (query === "(prefers-reduced-motion: reduce)") {
    return {
      matches: prefersReducedMotionMatches,
      media: query,
      onchange: null,
      addEventListener: (_event: string, listener: MatchMediaListener) => {
        reducedMotionListeners.push(listener);
      },
      removeEventListener: (_event: string, listener: MatchMediaListener) => {
        const index = reducedMotionListeners.indexOf(listener);
        if (index >= 0) {
          reducedMotionListeners.splice(index, 1);
        }
      },
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    };
  }

  return {
    matches: false,
    media: query,
    onchange: null,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    dispatchEvent: () => false,
  };
};

const setupMatchMedia = () => {
  window.matchMedia = jest.fn((query: string) =>
    createMatchMediaResult(query),
  ) as typeof window.matchMedia;
};

const flushDoubleAnimationFrame = async () => {
  await act(async () => {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
    });
  });
};

let po: ScrollRevealPageObject;
let intersectionObserver: ReturnType<typeof setupIntersectionObserverMock>;

describe("ScrollReveal", () => {
  beforeEach(() => {
    prefersReducedMotionMatches = false;
    reducedMotionListeners.length = 0;
    intersectionObserver = setupIntersectionObserverMock();
    po = new ScrollRevealPageObject();
    setupMatchMedia();
  });

  it("renders child content inside the reveal wrapper", async () => {
    po.renderScrollReveal();

    const root = screen.getByTestId(po.testId);
    await waitFor(() => {
      expect(intersectionObserver.getObservedElements()).toContain(root);
    });

    act(() => {
      intersectionObserver.triggerIntersection(root, true);
    });

    await waitFor(() => {
      expect(root).toHaveClass(scrollRevealStyles.revealed);
    });
    expect(screen.getByText("Scroll reveal")).toBeInTheDocument();
  });

  it("skips in-view gating when animateOnView is false", () => {
    po.renderScrollReveal({ animateOnView: false });

    expect(screen.getByText("Scroll reveal")).toBeInTheDocument();
    expect(screen.getByTestId(po.testId)).toHaveClass(
      scrollRevealStyles.revealed,
    );
  });

  it("shows a placeholder until revealed when deferUntilRevealed is set", () => {
    po.renderScrollReveal({ deferUntilRevealed: true });

    expect(screen.queryByText("Scroll reveal")).not.toBeInTheDocument();
    expect(screen.getByTestId(po.testId)).toHaveAttribute("aria-busy", "true");
    expect(
      document.querySelector(`.${scrollRevealStyles.placeholder}`),
    ).toBeInTheDocument();
  });

  it("forwards the reveal ref to callback and object refs", () => {
    const refCallback = jest.fn<(node: HTMLElement | null) => void>();
    const refObject = createRef<HTMLElement>();

    const { rerender } = po.renderScrollReveal({
      ref: refCallback,
    });
    expect(refCallback).toHaveBeenCalledWith(expect.any(HTMLElement));

    po.rerenderScrollReveal(rerender, { ref: refObject });
    expect(refObject.current).toBeInstanceOf(HTMLElement);
  });

  it("renders ScrollRevealItem with stagger index custom property", () => {
    po.renderScrollRevealItem({ index: 3 });

    const item = screen.getByTestId(po.itemTestId);
    expect(item).toHaveClass(scrollRevealStyles.item);
    expect(item.style.getPropertyValue("--reveal-index")).toBe("3");
  });

  it("keeps ScrollRevealOnce pending while out of view", () => {
    po.renderScrollRevealOnce();

    expect(screen.getByTestId(po.onceTestId)).toHaveClass(
      scrollRevealStyles.oncePending,
    );
  });

  it("reveals ScrollRevealOnce after the element enters view", async () => {
    po.renderScrollRevealOnce();

    const onceRoot = screen.getByTestId(po.onceTestId);
    await waitFor(() => {
      expect(intersectionObserver.getObservedElements()).toContain(onceRoot);
    });

    act(() => {
      intersectionObserver.triggerIntersection(onceRoot, true);
    });
    await flushDoubleAnimationFrame();

    await waitFor(() => {
      expect(onceRoot).toHaveClass(scrollRevealStyles.onceRevealed);
    });
  });

  it("reveals ScrollRevealOnce immediately when reduced motion is preferred", async () => {
    prefersReducedMotionMatches = true;
    po.renderScrollRevealOnce();

    const onceRoot = screen.getByTestId(po.onceTestId);
    await waitFor(() => {
      expect(intersectionObserver.getObservedElements()).toContain(onceRoot);
    });

    act(() => {
      intersectionObserver.triggerIntersection(onceRoot, true);
    });

    await waitFor(() => {
      expect(onceRoot).toHaveClass(scrollRevealStyles.onceRevealed);
    });
  });

  it("unsubscribes from prefers-reduced-motion when ScrollRevealOnce unmounts", () => {
    const { unmount } = po.renderScrollRevealOnce();

    unmount();

    expect(reducedMotionListeners).toHaveLength(0);
  });

  it("renders ScrollRevealBar width and delay custom properties", () => {
    po.renderScrollRevealBar({ delayMs: 120, width: "64%" });

    const barFillElement = document.querySelector(
      `.${scrollRevealStyles.barFill}`,
    ) as HTMLElement;
    expect(barFillElement).toBeInTheDocument();
    expect(barFillElement.style.getPropertyValue("--bar-width")).toBe("64%");
    expect(barFillElement.style.getPropertyValue("--bar-delay")).toBe("120ms");
  });

  it("formats TickerNumber with locale digit and separator segments", async () => {
    po.renderTickerInsideScrollReveal(
      { animateOnView: true },
      { active: true, value: 1200 },
    );
    const root = screen.getByTestId(po.testId);
    await waitFor(() => {
      expect(intersectionObserver.getObservedElements()).toContain(root);
    });
    act(() => {
      intersectionObserver.triggerIntersection(root, true);
    });

    expect(screen.getByRole("img", { hidden: true })).toHaveAttribute(
      "aria-label",
      "1,200",
    );
    expect(
      document.querySelectorAll(`.${scrollRevealStyles.digitSlot}`).length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelector(`.${scrollRevealStyles.tickerStatic}`),
    ).toBeInTheDocument();
  });

  it("does not animate TickerNumber when the parent reveal has not fired", () => {
    po.renderTickerInsideScrollReveal(
      { animateOnView: true, deferUntilRevealed: false },
      { value: 900 },
    );

    const strip = document.querySelector(
      `.${scrollRevealStyles.digitStrip}`,
    ) as HTMLElement | null;
    expect(strip).toBeInTheDocument();
    expect(strip?.style.transform).toContain("translateY");
  });

  it("uses reduced motion for TickerNumber without waiting on animation frames", () => {
    prefersReducedMotionMatches = true;
    po.renderTickerNumber({ active: true, value: 50 });

    const strip = document.querySelector(
      `.${scrollRevealStyles.digitStrip}`,
    ) as HTMLElement | null;
    expect(strip?.style.transform).toContain("translateY");
  });

  it("notifies ScrollRevealOnce when prefers-reduced-motion changes", () => {
    po.renderScrollRevealOnce();

    expect(reducedMotionListeners.length).toBeGreaterThan(0);
    act(() => {
      reducedMotionListeners[0]?.();
    });
  });

  it("starts the ticker digit animation after the next animation frame", async () => {
    const requestSpy = jest.spyOn(globalThis, "requestAnimationFrame");
    po.renderTickerNumber({ active: true, value: 64 });

    expect(requestSpy).toHaveBeenCalled();
    await flushDoubleAnimationFrame();
    requestSpy.mockRestore();
  });

  it("cancels the ticker animation frame when TickerNumber deactivates", () => {
    const cancelSpy = jest.spyOn(globalThis, "cancelAnimationFrame");
    const { rerender } = po.renderTickerNumber({ active: true, value: 80 });

    rerender(
      <TickerNumber data-testid={po.tickerTestId} value={80} active={false} />,
    );

    expect(cancelSpy).toHaveBeenCalled();
    cancelSpy.mockRestore();
  });
});
