const COLLECTION_COMMAND_FILTER_BROWSE_PATTERN =
  /^\s*(?:show\s+me|find\s+me|list|filter|search)\b/i;

const COLLECTION_COMMAND_FILTER_INTENT_PATTERN =
  /\b(?:save\s+(?:a\s+)?view|apply\s+filters?|releases?\s+from|from\s+the\s+\d{4}s|excluding|sorted\s+by|filter\s+to|crate\s+from|create\s+a\s+crate\s+from)\b/i;

export const isCollectionCommandFilterPrompt = (prompt: string): boolean => {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return false;
  }

  return (
    COLLECTION_COMMAND_FILTER_BROWSE_PATTERN.test(trimmed) ||
    COLLECTION_COMMAND_FILTER_INTENT_PATTERN.test(trimmed)
  );
};
