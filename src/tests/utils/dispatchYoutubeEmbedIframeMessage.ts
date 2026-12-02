const ensureYoutubeEmbedProbeContentWindow = (
  iframe: HTMLIFrameElement,
): Window => {
  if (iframe.contentWindow) {
    return iframe.contentWindow;
  }

  const mockWindow = { parent: window } as unknown as Window;
  Object.defineProperty(iframe, "contentWindow", {
    configurable: true,
    value: mockWindow,
  });

  return mockWindow;
};

export const dispatchYoutubeEmbedIframeMessage = (
  iframe: HTMLIFrameElement,
  payload: Record<string, unknown>,
): void => {
  const source = ensureYoutubeEmbedProbeContentWindow(iframe);

  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify(payload),
      source,
      origin: "https://www.youtube-nocookie.com",
    }),
  );
};
