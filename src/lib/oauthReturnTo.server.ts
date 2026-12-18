import "server-only";

export const DEFAULT_OAUTH_RETURN_TO = "/collection";

export const OAUTH_RETURN_TO_COOKIE = "oauth_return_to";

export const parseOAuthReturnTo = (
  value: string | null | undefined,
): string => {
  if (!value?.trim()) {
    return DEFAULT_OAUTH_RETURN_TO;
  }

  const trimmed = value.trim();

  if (!(trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
    return DEFAULT_OAUTH_RETURN_TO;
  }

  if (trimmed.includes("..")) {
    return DEFAULT_OAUTH_RETURN_TO;
  }

  try {
    const url = new URL(trimmed, "http://localhost");
    if (!url.pathname || url.pathname === "/") {
      return DEFAULT_OAUTH_RETURN_TO;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return DEFAULT_OAUTH_RETURN_TO;
  }
};

export const buildOAuthSuccessRedirectPath = (returnTo: string): string => {
  const safeReturnTo = parseOAuthReturnTo(returnTo);
  const url = new URL(safeReturnTo, "http://localhost");
  url.searchParams.set("auth", "success");
  return `${url.pathname}${url.search}${url.hash}`;
};
