import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  AdminDashboardClientPageObject,
  mockUseRedirectIfUnauthenticated,
} from "src/components/AdminDashboard/AdminDashboardClient.po";
import { screen, waitFor } from "test-utils";

let po: AdminDashboardClientPageObject;

describe("AdminDashboardClient", () => {
  beforeEach(() => {
    mockUseRedirectIfUnauthenticated.mockReturnValue({
      shouldRedirectHome: false,
      isCheckingAuth: false,
    });
    po = new AdminDashboardClientPageObject();
  });

  it("when stats and pulse load, renders the live panel and section nav", async () => {
    po.renderAdminDashboardClient();

    await waitFor(() => {
      expect(screen.getByTestId("fmdAdminLivePanel")).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: "Live" })).toHaveAttribute(
      "href",
      "#live",
    );
    expect(screen.getByRole("heading", { name: "Live" })).toBeInTheDocument();
  });

  it("when the client should redirect home, renders nothing", () => {
    mockUseRedirectIfUnauthenticated.mockReturnValue({
      shouldRedirectHome: true,
      isCheckingAuth: false,
    });

    const { container } = po.renderAdminDashboardClient();

    expect(container).toBeEmptyDOMElement();
  });
});
