const originalError = console.error;

const isSuppressedTestConsoleError = (msg: string): boolean =>
  msg.includes("not wrapped in act") ||
  msg.includes("not configured to support act") ||
  msg.includes("Failed to list public crates for static generation:") ||
  msg.includes("Failed to list public playlists for static generation:") ||
  msg.includes("Not implemented: navigation to another Document");

const errorLikeMessage = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }
  if (value instanceof Error) {
    return value.message;
  }
  if (typeof value === "object" && value !== null && "message" in value) {
    const message = (value as { message: unknown }).message;
    if (typeof message === "string") {
      return message;
    }
  }
  return "";
};

const testConsoleErrorMessage = (args: unknown[]): string =>
  args
    .map(errorLikeMessage)
    .filter((part) => part.length > 0)
    .join("\n");

console.error = (...args: unknown[]) => {
  if (isSuppressedTestConsoleError(testConsoleErrorMessage(args))) {
    return;
  }
  originalError.apply(console, args);
};
