export const DEFAULT_JEST_DOCUMENT_URL = "http://localhost/";

const toSameOriginPath = (url: string) => {
  const parsed = new URL(url, DEFAULT_JEST_DOCUMENT_URL);
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
};

export const setWindowLocation = (url: string) => {
  window.history.replaceState(window.history.state, "", toSameOriginPath(url));
};

export const resetWindowLocation = () => {
  window.history.replaceState(
    window.history.state,
    "",
    new URL(DEFAULT_JEST_DOCUMENT_URL).pathname,
  );
};
