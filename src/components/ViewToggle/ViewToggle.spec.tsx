import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ViewTogglePageObject } from "src/components/ViewToggle/ViewToggle.po";
import { screen } from "test-utils";

let po: ViewTogglePageObject;

describe("ViewToggle", () => {
  beforeEach(() => {
    po = new ViewTogglePageObject();
  });

  it("groups Grid, Table, and Random in a collection view fieldset", () => {
    po.renderViewToggle();

    expect(
      screen.getByRole("group", { name: "Collection view mode" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Grid" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Random" })).toBeInTheDocument();
  });

  it("highlights active view", () => {
    const { rerender } = po.renderViewToggle({ currentView: "card" });

    expect(screen.getByRole("button", { name: "Grid" })).toBePressed();
    expect(screen.getByRole("button", { name: "Table" })).not.toBePressed();

    po.rerenderViewToggle(rerender, { currentView: "list" });
    expect(screen.getByRole("button", { name: "Table" })).toBePressed();
    expect(screen.getByRole("button", { name: "Grid" })).not.toBePressed();
  });

  it.each([
    ["list", "Grid", "card"] as const,
    ["card", "Table", "list"] as const,
  ])(
    "calls onViewChange when %s is active and %s is clicked",
    async (currentView, buttonName, nextView) => {
      const user = userEvent.setup();
      po.renderViewToggle({ currentView });

      await user.click(screen.getByRole("button", { name: buttonName }));

      expect(po.onViewChange).toHaveBeenCalledWith(nextView);
    },
  );

  it("scrolls to top when a view mode button is clicked", async () => {
    const user = userEvent.setup();
    const scrollToSpy = po.mockScrollTo();
    po.renderViewToggle({ currentView: "list" });

    await user.click(screen.getByRole("button", { name: "Grid" }));

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("calls onViewChange when random view is clicked (not already in random)", async () => {
    const user = userEvent.setup();
    po.renderViewToggle({ currentView: "card" });

    const randomButton = screen.getByRole("button", {
      name: "Random",
    });
    await user.click(randomButton);

    expect(po.onViewChange).toHaveBeenCalledWith("random");
  });

  it("calls onRandomClick when random button is clicked while already in random view", async () => {
    const user = userEvent.setup();
    po.renderViewToggle({
      currentView: "random",
      onRandomClick: po.onRandomClick,
    });

    const randomButton = screen.getByRole("button", {
      name: "Random",
    });
    await user.click(randomButton);

    expect(po.onRandomClick).toHaveBeenCalled();
    expect(po.onViewChange).not.toHaveBeenCalled();
  });

  it("does not show a crates control in the view toggle", () => {
    po.renderViewToggle();

    expect(
      screen.queryByRole("button", { name: /crates/i }),
    ).not.toBeInTheDocument();
  });

  it("applies custom className", () => {
    const { container } = po.renderViewToggle({ className: "custom-class" });

    expect(container.firstChild).toHaveClass("custom-class");
  });
});
