import { describe, expect, it } from "@jest/globals";
import { Notice } from "src/ui/Notice/Notice.component";
import styles from "src/ui/Notice/Notice.module.css";
import { render, screen } from "test-utils";

describe("Notice", () => {
  it("renders destructive notices as alerts", () => {
    render(<Notice variant="destructive">OAuth failed</Notice>);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass(styles.notice, styles.destructive);
    expect(alert).toHaveTextContent("OAuth failed");
  });

  it("renders info and warning notices with optional actions", () => {
    render(
      <>
        <Notice variant="info" role="status">
          Pending email
        </Notice>
        <Notice
          variant="warning"
          actions={<button type="button">Resend</button>}
        >
          Unverified email
        </Notice>
      </>,
    );

    expect(screen.getByText("Pending email")).toHaveClass(styles.messageInfo);
    expect(screen.getByText("Unverified email")).toHaveClass(
      styles.messageWarning,
    );
    expect(screen.getByRole("button", { name: "Resend" })).toBeInTheDocument();
  });
});
