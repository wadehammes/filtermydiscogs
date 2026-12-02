export const dispatchYoutubeEmbedIframeMessage = (
  iframe: HTMLIFrameElement,
  payload: Record<string, unknown>,
): void => {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify(payload),
      source: iframe.contentWindow,
      origin: "https://www.youtube-nocookie.com",
    }),
  );
};
