import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useScrollRevealInView } from "src/hooks/useScrollRevealInView.hook";
import { setupIntersectionObserverMock } from "src/tests/mocks/mockIntersectionObserver.mock";
import { render, screen, waitFor } from "test-utils";

const mockUsePlaybackPageScrollElement = jest.fn<() => HTMLElement | null>();

jest.mock(
  "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook",
  () => ({
    usePlaybackPageScrollElement: () => mockUsePlaybackPageScrollElement(),
  }),
);

const ScrollRevealHarness = () => {
  const { ref } = useScrollRevealInView();

  return <div ref={ref} data-testid="fmdScrollRevealSentinel" />;
};

describe("useScrollRevealInView", () => {
  let intersectionObserver: ReturnType<typeof setupIntersectionObserverMock>;

  beforeEach(() => {
    intersectionObserver = setupIntersectionObserverMock();
    jest.clearAllMocks();
  });

  it("observes against the viewport when there is no PlaybackPageShell scroll root", async () => {
    mockUsePlaybackPageScrollElement.mockReturnValue(null);

    render(<ScrollRevealHarness />);

    const sentinel = screen.getByTestId("fmdScrollRevealSentinel");

    await waitFor(() => {
      expect(intersectionObserver.getObservedElements()).toContain(sentinel);
    });
    expect(intersectionObserver.getLastObserverRoot()).toBeNull();
  });
});
