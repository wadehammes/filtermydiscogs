import { describe, expect, it } from "@jest/globals";
import { Badge } from "src/ui/Badge/Badge.component";
import styles from "src/ui/Badge/Badge.module.css";
import { render, screen } from "test-utils";

describe("Badge", () => {
  it("renders the default uppercase pill variant", () => {
    render(<Badge>Default</Badge>);

    const badge = screen.getByText("Default");
    expect(badge).toHaveClass(styles.badge, styles.default);
  });

  it("renders the muted and syntax variants", () => {
    render(
      <>
        <Badge variant="muted">Beta</Badge>
        <Badge variant="syntax">⌘K</Badge>
      </>,
    );

    expect(screen.getByText("Beta")).toHaveClass(styles.muted);
    expect(screen.getByText("⌘K")).toHaveClass(styles.syntax);
  });
});
