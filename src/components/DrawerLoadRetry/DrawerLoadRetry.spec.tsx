import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { DrawerLoadRetryPageObject } from "src/components/DrawerLoadRetry/DrawerLoadRetry.po";
import { screen } from "test-utils";

let po: DrawerLoadRetryPageObject;

describe("DrawerLoadRetry", () => {
  beforeEach(() => {
    po = new DrawerLoadRetryPageObject();
  });

  it("calls onRetry when Try again is pressed", async () => {
    po.renderDrawerLoadRetry();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(po.onRetry).toHaveBeenCalledTimes(1);
  });

  it("uses the default test id and shows the in-progress label while retrying", () => {
    po.renderDrawerLoadRetry({ testId: undefined, isRetrying: true });

    expect(screen.getByTestId("fmdDrawerLoadRetry")).toBeInTheDocument();
    expect(screen.getByText("Trying again")).toBeInTheDocument();
  });
});
