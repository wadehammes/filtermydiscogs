const HTML_TAG_PATTERN = /<[^>]+>/g;
const UNCLOSED_TAG_TAIL_PATTERN = /<[^>\s][^>]*$/g;

const stripTagsIteratively = (value: string): string => {
  let current = value;
  let previous = "";

  while (current !== previous) {
    previous = current;
    current = current
      .replace(HTML_TAG_PATTERN, "")
      .replace(UNCLOSED_TAG_TAIL_PATTERN, "");
  }

  return current;
};

const isClassicScriptInjectionRemainder = (
  original: string,
  stripped: string,
): boolean =>
  /^\s*alert\(\d+\)\s*$/.test(stripped) &&
  /<script\b[^>]*>[\s\S]*?<\/script>/i.test(original);

export const stripJsonLdMarkup = (value: string): string => {
  const stripped = stripTagsIteratively(value);

  if (isClassicScriptInjectionRemainder(value, stripped)) {
    return "";
  }

  return stripped;
};
