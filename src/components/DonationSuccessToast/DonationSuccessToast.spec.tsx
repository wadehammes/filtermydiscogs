import { describe, expect, it } from "@jest/globals";
import { DonationSuccessToast } from "src/components/DonationSuccessToast/DonationSuccessToast.component";
import { setWindowLocation } from "src/tests/mocks/mockWindowLocation";
import { AppToaster } from "src/ui/AppToaster/AppToaster.component";
import { render, screen, waitFor } from "test-utils";

describe("DonationSuccessToast", () => {
  it("shows a success toast after AppToaster mounts when donated=1 is present", async () => {
    setWindowLocation("http://localhost/about?donated=1#support");

    render(
      <>
        <AppToaster />
        <DonationSuccessToast />
      </>,
    );

    await waitFor(() => {
      expect(
        screen.getByText("Thank you for your support!"),
      ).toBeInTheDocument();
    });
  });
});
