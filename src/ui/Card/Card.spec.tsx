import { describe, expect, it } from "@jest/globals";
import { Card } from "src/ui/Card/Card.component";
import styles from "src/ui/Card/Card.module.css";
import { cardClasses } from "src/ui/Card/cardClasses";
import { render, screen } from "test-utils";

describe("Card", () => {
  it("renders elevated and interactive variants", () => {
    render(
      <>
        <Card data-testid="elevated">Panel</Card>
        <Card variant="interactive" data-testid="interactive">
          Link shell
        </Card>
      </>,
    );

    expect(screen.getByTestId("elevated")).toHaveClass(styles.elevated);
    expect(screen.getByTestId("interactive")).toHaveClass(styles.interactive);
  });

  it("merges class names via cardClasses", () => {
    expect(cardClasses("elevated", "extra")).toContain(styles.elevated);
    expect(cardClasses("elevated", "extra")).toContain("extra");
  });
});
