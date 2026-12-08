import { describe, expect, it } from "@jest/globals";
import { render, screen, waitFor } from "test-utils";
import { OverlayStack } from "./OverlayStack.component";
import { usePortaledOverlayContainer } from "./useOverlayStack.hook";

const PortalConsumer = () => {
  const container = usePortaledOverlayContainer();
  return (
    <span data-testid="portal-consumer">
      {container ? "has-portal" : "no-portal"}
    </span>
  );
};

describe("OverlayStack", () => {
  it("exposes a portal mount for nested portaled popups", () => {
    render(
      <OverlayStack>
        <PortalConsumer />
      </OverlayStack>,
    );

    expect(screen.getByTestId("portal-consumer")).toHaveTextContent(
      "has-portal",
    );
    expect(
      document.querySelector("[data-overlay-stack-portal]"),
    ).toBeInTheDocument();
  });

  it("uses the nearest nested stack portal", () => {
    render(
      <OverlayStack>
        <OverlayStack>
          <PortalConsumer />
        </OverlayStack>
      </OverlayStack>,
    );

    const portals = document.querySelectorAll("[data-overlay-stack-portal]");
    expect(portals).toHaveLength(2);
    expect(screen.getByTestId("portal-consumer")).toHaveTextContent(
      "has-portal",
    );
  });

  it("mounts an escaped portal on document.body when escapeStackingContext is set", async () => {
    render(
      <OverlayStack
        escapeStackingContext
        popoverZIndex="calc(var(--z-9-playback-dock) + 1)"
      >
        <PortalConsumer />
      </OverlayStack>,
    );

    expect(await screen.findByTestId("portal-consumer")).toHaveTextContent(
      "has-portal",
    );

    const escapedPortal = await waitFor(() => {
      const node = document.body.querySelector("[data-overlay-stack-escape]");
      expect(node).toBeInTheDocument();
      return node as HTMLElement;
    });
    expect(
      escapedPortal.style.getPropertyValue("--overlay-stack-popover-z"),
    ).toBe("calc(var(--z-9-playback-dock) + 1)");
  });

  it("uses drawer popover z-index when escapeStackingContext targets the bottom drawer", async () => {
    render(
      <OverlayStack
        escapeStackingContext
        popoverZIndex="calc(var(--z-10-bottom-drawer) + 1)"
      >
        <PortalConsumer />
      </OverlayStack>,
    );

    expect(await screen.findByTestId("portal-consumer")).toHaveTextContent(
      "has-portal",
    );

    const escapedPortal = await waitFor(() => {
      const node = document.body.querySelector("[data-overlay-stack-escape]");
      expect(node).toBeInTheDocument();
      return node as HTMLElement;
    });
    expect(
      escapedPortal.style.getPropertyValue("--overlay-stack-popover-z"),
    ).toBe("calc(var(--z-10-bottom-drawer) + 1)");
  });
});
