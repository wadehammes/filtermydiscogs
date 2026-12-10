type BuildDiscogsOAuthStartUrlOptions = {
  force?: boolean;
  returnTo?: string;
};

export const buildDiscogsOAuthStartUrl = (
  options?: BuildDiscogsOAuthStartUrlOptions,
): string => {
  const params = new URLSearchParams();
  if (options?.force) {
    params.set("force", "1");
  }
  if (options?.returnTo) {
    params.set("returnTo", options.returnTo);
  }
  const query = params.toString();
  return `/api/auth/discogs${query ? `?${query}` : ""}`;
};
