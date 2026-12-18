import { describe, expect, it } from "@jest/globals";
import {
  buildOAuthSuccessRedirectPath,
  DEFAULT_OAUTH_RETURN_TO,
  parseOAuthReturnTo,
} from "src/lib/oauthReturnTo.server";

describe("oauthReturnTo", () => {
  it("defaults invalid return targets to collection", () => {
    expect(parseOAuthReturnTo(null)).toBe(DEFAULT_OAUTH_RETURN_TO);
    expect(parseOAuthReturnTo("https://evil.example")).toBe(
      DEFAULT_OAUTH_RETURN_TO,
    );
    expect(parseOAuthReturnTo("//evil.example")).toBe(DEFAULT_OAUTH_RETURN_TO);
    expect(parseOAuthReturnTo("/contact/../admin")).toBe(
      DEFAULT_OAUTH_RETURN_TO,
    );
  });

  it("accepts same-origin relative paths", () => {
    expect(parseOAuthReturnTo("/contact")).toBe("/contact");
    expect(parseOAuthReturnTo("/about#support")).toBe("/about#support");
  });

  it("maps the marketing home path to collection after login", () => {
    expect(parseOAuthReturnTo("/")).toBe(DEFAULT_OAUTH_RETURN_TO);
  });

  it("appends auth=success to the redirect path", () => {
    expect(buildOAuthSuccessRedirectPath("/contact")).toBe(
      "/contact?auth=success",
    );
    expect(buildOAuthSuccessRedirectPath("/collection")).toBe(
      "/collection?auth=success",
    );
  });
});
