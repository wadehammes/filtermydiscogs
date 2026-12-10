import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock(
  "src/components/ContactPageClient/ContactPageClient.component",
  () => ({
    ContactPageClient: () => <div data-testid="fmdContactPageClient" />,
  }),
);

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => <footer data-testid="fmdPageFooter" />,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="fmdPublicAuthLayout">{children}</div>
  ),
}));

describe("ContactPage", () => {
  it("renders the contact page shell", async () => {
    const { default: ContactPage } = await import("src/app/contact/page");

    render(<ContactPage />);

    expect(screen.getByTestId("fmdPublicAuthLayout")).toBeInTheDocument();
    expect(screen.getByTestId("fmdContactPageClient")).toBeInTheDocument();
  });
});
