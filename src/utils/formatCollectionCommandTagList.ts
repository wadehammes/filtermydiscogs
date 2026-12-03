export const formatCollectionCommandTagList = (
  tags: readonly string[],
  max = 24,
): string => {
  if (tags.length === 0) {
    return "";
  }

  if (tags.length <= max) {
    return tags.join(", ");
  }

  return `${tags.slice(0, max).join(", ")} (+${tags.length - max} more)`;
};
