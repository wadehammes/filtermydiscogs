import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { Switch } from "src/ui/Switch/Switch.component";
import { render, screen } from "test-utils";

describe("Switch", () => {
  const onChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("when clicked, fires onChange and exposes a switch role", async () => {
    const user = userEvent.setup();

    render(
      <label htmlFor="public-link-switch">
        <Switch
          id="public-link-switch"
          checked={false}
          onChange={onChange}
          aria-label="Public link"
        />
      </label>,
    );

    const control = screen.getByRole("switch", { name: "Public link" });
    expect(control).not.toBeChecked();

    await user.click(control);

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
