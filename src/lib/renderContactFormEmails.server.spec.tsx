import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockRender =
  jest.fn<
    (template: unknown, options?: { plainText?: boolean }) => Promise<string>
  >();

jest.mock("react-email", () => ({
  render: (template: unknown, options?: { plainText?: boolean }) =>
    mockRender(template, options),
}));

let renderContactFormReceivedEmail: typeof import("src/lib/renderContactFormEmails.server").renderContactFormReceivedEmail;
let renderContactFormSupportEmail: typeof import("src/lib/renderContactFormEmails.server").renderContactFormSupportEmail;

beforeEach(async () => {
  jest.resetModules();
  mockRender.mockReset();
  mockRender.mockImplementation(async (_template, options) => {
    if (options?.plainText) {
      return "plain-text-body";
    }
    return "<html>contact-form-body</html>";
  });

  const module = await import("src/lib/renderContactFormEmails.server");
  renderContactFormReceivedEmail = module.renderContactFormReceivedEmail;
  renderContactFormSupportEmail = module.renderContactFormSupportEmail;
});

describe("renderContactFormEmails", () => {
  it("returns subject, html, and plain text for the user receipt", async () => {
    const result = await renderContactFormReceivedEmail({ name: "Jamie" });

    expect(result.subject).toBe("We received your FilterMyDisco.gs message");
    expect(result.html).toBe("<html>contact-form-body</html>");
    expect(result.text).toBe("plain-text-body");
    expect(mockRender).toHaveBeenCalledTimes(2);
  });

  it("returns subject, html, and plain text for the support inbox copy", async () => {
    const result = await renderContactFormSupportEmail({
      category: "feature_request",
      message: "Please add X",
      name: "Jamie",
      reporterEmail: "jamie@example.com",
      username: "waxdj",
    });

    expect(result.subject).toBe(
      "FilterMyDisco.gs contact [Feature idea] from Jamie",
    );
    expect(result.html).toBe("<html>contact-form-body</html>");
    expect(result.text).toBe("plain-text-body");
    expect(mockRender).toHaveBeenCalledTimes(2);
  });

  it("renders support mail without optional signed-in metadata", async () => {
    const result = await renderContactFormSupportEmail({
      category: "other",
      message: "Thanks",
      name: "Guest",
      reporterEmail: "guest@example.com",
    });

    expect(result.subject).toBe("FilterMyDisco.gs contact [Other] from Guest");
    expect(mockRender).toHaveBeenCalledTimes(2);
  });
});
