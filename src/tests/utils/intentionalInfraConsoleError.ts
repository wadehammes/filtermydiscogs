export const isIntentionalInfraConsoleErrorMessage = (
  message: string,
): boolean =>
  message.includes("not wrapped in act") ||
  message.includes("not configured to support act") ||
  message.includes("Not implemented: navigation to another Document") ||
  message.includes("Failed to list public crates for static generation:") ||
  message.includes("Failed to list public playlists for static generation:") ||
  message.includes(
    "Failed to load canonical owner crate seeds for static params:",
  ) ||
  message.includes(
    "Failed to load canonical owner playlist seeds for static params:",
  ) ||
  message.includes(
    "Failed to resolve canonical owner public crate seed ids:",
  ) ||
  message.includes(
    "Failed to resolve canonical owner public playlist seed ids:",
  ) ||
  /^Failed to load public (crate|playlist) /.test(message) ||
  message.includes("Failed to load public release metadata for");
