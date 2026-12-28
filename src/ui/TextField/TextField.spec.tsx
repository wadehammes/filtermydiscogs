import { describe, expect, it } from "@jest/globals";
import { TextArea, TextField } from "src/ui/TextField/TextField.component";
import styles from "src/ui/TextField/TextField.module.css";
import { render, screen } from "test-utils";

describe("TextField", () => {
  it("renders an input with modal field chrome and validated-field", () => {
    render(<TextField aria-label="Crate name" defaultValue="Test" />);

    const input = screen.getByRole("textbox", { name: "Crate name" });
    expect(input).toHaveClass("validated-field", styles.input);
    expect(input).toHaveValue("Test");
  });

  it("renders a textarea with modal field chrome and validated-field", () => {
    render(<TextArea aria-label="Message" defaultValue="Hello" rows={3} />);

    const textarea = screen.getByRole("textbox", { name: "Message" });
    expect(textarea).toHaveClass("validated-field", styles.textarea);
    expect(textarea).toHaveValue("Hello");
  });
});
