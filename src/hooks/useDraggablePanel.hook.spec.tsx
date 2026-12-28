import { beforeEach, describe, expect, it } from "@jest/globals";
import { useDraggablePanel } from "src/hooks/useDraggablePanel.hook";
import { DEFAULT_VIDEO_PANEL_INITIAL_SCALE } from "src/utils/videoPanelLayoutStorage";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "test-utils";

const DraggablePanelHarness = ({
  enabled = true,
  storageKey = "test-panel-layout",
}: {
  enabled?: boolean;
  storageKey?: string;
}) => {
  const {
    panelRef,
    position,
    scale,
    resetLayout,
    handlePointerDown,
    isDragging,
  } = useDraggablePanel({
    enabled,
    storageKey,
  });
  return (
    <div>
      <div
        ref={panelRef}
        data-testid="fmdDraggablePanelHarness"
        data-position={position ? `${position.x},${position.y}` : "null"}
        data-dragging={isDragging ? "true" : "false"}
        onPointerDown={handlePointerDown}
        style={{
          width: 320,
          height: 200,
          position: "fixed",
        }}
      />
      <div data-testid="fmdDraggablePanelScale">{scale}</div>
      <button type="button" onClick={resetLayout}>
        Reset layout
      </button>
    </div>
  );
};
describe("useDraggablePanel", () => {
  beforeEach(() => {
    sessionStorage.clear();
    HTMLElement.prototype.setPointerCapture = jest.fn();
    HTMLElement.prototype.releasePointerCapture = jest.fn();
    Element.prototype.getBoundingClientRect = jest.fn(function (this: Element) {
      if (this.getAttribute("data-testid") === "fmdDraggablePanelHarness") {
        return {
          x: 0,
          y: 0,
          width: 320,
          height: 200,
          top: 0,
          left: 0,
          right: 320,
          bottom: 200,
          toJSON: () => ({}),
        };
      }
      return {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        toJSON: () => ({}),
      };
    });
  });
  it("when disabled, keeps position null and does not attach drag behavior", () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: false,
        storageKey: "disabled-panel",
      }),
    );

    expect(result.current.position).toBeNull();
    expect(result.current.isDragging).toBe(false);
    expect(result.current.isResizing).toBe(false);
  });

  it("returns a null position and the default initial scale by default", () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "test-panel-layout",
      }),
    );
    expect(result.current.position).toBeNull();
    expect(result.current.scale).toBe(DEFAULT_VIDEO_PANEL_INITIAL_SCALE);
    expect(result.current.isDragging).toBe(false);
    expect(result.current.isResizing).toBe(false);
  });
  it("restores a stored layout after the panel has dimensions", async () => {
    sessionStorage.setItem(
      "test-panel-layout",
      JSON.stringify({
        position: {
          x: 120,
          y: 80,
        },
        scale: 0.75,
      }),
    );
    render(<DraggablePanelHarness />);
    await waitFor(() => {
      expect(screen.getByTestId("fmdDraggablePanelHarness")).toHaveAttribute(
        "data-position",
        "120,80",
      );
    });
    expect(screen.getByTestId("fmdDraggablePanelScale")).toHaveTextContent(
      "0.75",
    );
  });
  it("restores legacy position-only sessionStorage values", async () => {
    sessionStorage.setItem(
      "test-panel-layout",
      JSON.stringify({
        x: 120,
        y: 80,
      }),
    );
    render(<DraggablePanelHarness />);
    await waitFor(() => {
      expect(screen.getByTestId("fmdDraggablePanelHarness")).toHaveAttribute(
        "data-position",
        "120,80",
      );
    });
    expect(screen.getByTestId("fmdDraggablePanelScale")).toHaveTextContent("1");
  });
  it("falls back to the docked default when a stored position no longer fits", async () => {
    sessionStorage.setItem(
      "test-panel-layout",
      JSON.stringify({
        position: {
          x: 2000,
          y: 80,
        },
        scale: 1,
      }),
    );
    render(<DraggablePanelHarness />);
    await waitFor(() => {
      expect(screen.getByTestId("fmdDraggablePanelHarness")).toHaveAttribute(
        "data-position",
        "null",
      );
    });
    await waitFor(() => {
      expect(sessionStorage.getItem("test-panel-layout")).toBeNull();
    });
  });
  it("clears a stored layout when resetLayout is called", async () => {
    sessionStorage.setItem(
      "test-panel-layout",
      JSON.stringify({
        position: {
          x: 120,
          y: 80,
        },
        scale: 0.75,
      }),
    );
    render(<DraggablePanelHarness />);
    await waitFor(() => {
      expect(screen.getByTestId("fmdDraggablePanelHarness")).toHaveAttribute(
        "data-position",
        "120,80",
      );
    });
    act(() => {
      screen
        .getByRole("button", {
          name: "Reset layout",
        })
        .click();
    });
    expect(screen.getByTestId("fmdDraggablePanelHarness")).toHaveAttribute(
      "data-position",
      "null",
    );
    expect(screen.getByTestId("fmdDraggablePanelScale")).toHaveTextContent(
      String(DEFAULT_VIDEO_PANEL_INITIAL_SCALE),
    );
    expect(sessionStorage.getItem("test-panel-layout")).toBeNull();
  });

  it("when the user drags past the activation threshold, updates the floating position", async () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "drag-panel-layout",
      }),
    );

    const panel = document.createElement("div");
    document.body.appendChild(panel);

    jest.spyOn(panel, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      width: 320,
      height: 200,
      top: 0,
      left: 0,
      right: 320,
      bottom: 200,
      toJSON: () => ({}),
    });

    const setPointerCapture = jest.fn();

    act(() => {
      result.current.panelRef.current = panel;
      result.current.handlePointerDown({
        preventDefault: jest.fn(),
        currentTarget: { setPointerCapture },
        target: panel,
        clientX: 100,
        clientY: 100,
        pointerId: 1,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      fireEvent.pointerMove(window, {
        clientX: 120,
        clientY: 130,
        pointerId: 1,
        buttons: 1,
      });
    });

    await waitFor(() => {
      expect(result.current.isDragging).toBe(true);
    });

    expect(result.current.position).toEqual({ x: 20, y: 30 });

    panel.remove();
  });

  it("ignores pointerdown on nested buttons so controls stay clickable", () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "button-panel-layout",
      }),
    );

    const panel = document.createElement("div");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Play";
    panel.appendChild(button);
    document.body.appendChild(panel);

    act(() => {
      result.current.panelRef.current = panel;
    });

    act(() => {
      result.current.handlePointerDown({
        preventDefault: jest.fn(),
        currentTarget: { setPointerCapture: jest.fn() },
        target: button,
        clientX: 50,
        clientY: 50,
        pointerId: 2,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    expect(result.current.isDragging).toBe(false);

    panel.remove();
  });

  it("when resize starts from a docked panel, anchors position and enters resizing state", () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "resize-panel-layout",
      }),
    );

    const panel = document.createElement("div");
    document.body.appendChild(panel);

    jest.spyOn(panel, "getBoundingClientRect").mockReturnValue({
      x: 100,
      y: 120,
      width: 320,
      height: 200,
      top: 120,
      left: 100,
      right: 420,
      bottom: 320,
      toJSON: () => ({}),
    });

    act(() => {
      result.current.panelRef.current = panel;
    });

    act(() => {
      result.current.handleResizePointerDown("se")({
        preventDefault: jest.fn(),
        stopPropagation: jest.fn(),
        currentTarget: { setPointerCapture: jest.fn() },
        clientX: 400,
        clientY: 300,
        pointerId: 3,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    expect(result.current.isResizing).toBe(true);
    expect(result.current.position).toEqual({ x: 100, y: 120 });

    panel.remove();
  });

  it("when pointer lifts before the drag threshold, does not enter dragging state", async () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "pending-drag-panel-layout",
      }),
    );

    const panel = document.createElement("div");
    document.body.appendChild(panel);

    jest.spyOn(panel, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      width: 320,
      height: 200,
      top: 0,
      left: 0,
      right: 320,
      bottom: 200,
      toJSON: () => ({}),
    });

    act(() => {
      result.current.panelRef.current = panel;
      result.current.handlePointerDown({
        preventDefault: jest.fn(),
        currentTarget: { setPointerCapture: jest.fn() },
        target: panel,
        clientX: 40,
        clientY: 40,
        pointerId: 8,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      fireEvent.pointerMove(window, {
        clientX: 42,
        clientY: 41,
        pointerId: 8,
        buttons: 1,
      });
    });

    act(() => {
      fireEvent.pointerUp(window, { pointerId: 8 });
    });

    expect(result.current.isDragging).toBe(false);
    expect(result.current.position).toBeNull();

    panel.remove();
  });

  it("when resize ends, persists the updated scale to sessionStorage", async () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "resize-persist-panel-layout",
      }),
    );

    const panel = document.createElement("div");
    panel.dataset.chromeHeight = "48";
    document.body.appendChild(panel);

    jest.spyOn(panel, "getBoundingClientRect").mockReturnValue({
      x: 80,
      y: 90,
      width: 320,
      height: 200,
      top: 90,
      left: 80,
      right: 400,
      bottom: 290,
      toJSON: () => ({}),
    });

    act(() => {
      result.current.panelRef.current = panel;
    });

    act(() => {
      result.current.handleResizePointerDown("se")({
        preventDefault: jest.fn(),
        stopPropagation: jest.fn(),
        currentTarget: { setPointerCapture: jest.fn() },
        clientX: 390,
        clientY: 280,
        pointerId: 9,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      fireEvent.pointerMove(window, {
        clientX: 450,
        clientY: 320,
        pointerId: 9,
        buttons: 1,
      });
    });

    await act(async () => {
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(resolve);
        });
      });
    });

    act(() => {
      fireEvent.pointerUp(window, { pointerId: 9 });
    });

    await waitFor(() => {
      expect(result.current.isResizing).toBe(false);
    });

    await waitFor(() => {
      const stored = sessionStorage.getItem("resize-persist-panel-layout");
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored ?? "{}") as {
        position: { x: number; y: number };
        scale: number;
      };
      expect(parsed.scale).toBeGreaterThan(DEFAULT_VIDEO_PANEL_INITIAL_SCALE);
      expect(parsed.position).toEqual({ x: 80, y: 90 });
    });

    panel.remove();
  });

  it("when drag ends, persists the floating position to sessionStorage", async () => {
    const { result } = renderHook(() =>
      useDraggablePanel({
        enabled: true,
        storageKey: "drag-persist-panel-layout",
      }),
    );

    const panel = document.createElement("div");
    document.body.appendChild(panel);

    jest.spyOn(panel, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      width: 320,
      height: 200,
      top: 0,
      left: 0,
      right: 320,
      bottom: 200,
      toJSON: () => ({}),
    });

    const setPointerCapture = jest.fn();

    act(() => {
      result.current.panelRef.current = panel;
      result.current.handlePointerDown({
        preventDefault: jest.fn(),
        currentTarget: { setPointerCapture },
        target: panel,
        clientX: 100,
        clientY: 100,
        pointerId: 6,
      } as unknown as React.PointerEvent<HTMLElement>);
    });

    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      fireEvent.pointerMove(window, {
        clientX: 120,
        clientY: 130,
        pointerId: 6,
        buttons: 1,
      });
    });

    await waitFor(() => {
      expect(result.current.isDragging).toBe(true);
    });

    act(() => {
      fireEvent.pointerUp(window, { pointerId: 6 });
    });

    await waitFor(() => {
      expect(result.current.isDragging).toBe(false);
    });

    await waitFor(() => {
      const stored = sessionStorage.getItem("drag-persist-panel-layout");
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored ?? "{}") as {
        position: { x: number; y: number };
        scale: number;
      };
      expect(parsed.position).toEqual({ x: 20, y: 30 });
      expect(parsed.scale).toBe(DEFAULT_VIDEO_PANEL_INITIAL_SCALE);
    });

    panel.remove();
  });
});
