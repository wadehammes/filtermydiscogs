import { describe, expect, it } from "@jest/globals";
import { Tooltip } from "src/ui/Tooltip/Tooltip.component";
import { render, screen } from "test-utils";

describe("Tooltip", () => {
  it("renders trigger with popup content in the provider tree", () => {
    render(
      <Tooltip.Provider delay={0} closeDelay={0}>
        <Tooltip.Root>
          <Tooltip.Trigger type="button">Count</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner side="top">
              <Tooltip.Popup>Similar releases capped at 50.</Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>,
    );

    expect(screen.getByRole("button", { name: "Count" })).toBeInTheDocument();
  });
});
