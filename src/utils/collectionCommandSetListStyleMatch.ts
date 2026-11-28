const normalizeStyleLabel = (tag: string): string => tag.trim().toLowerCase();

export const styleMatchesCollectionTag = (
  candidateTag: string,
  targetStyles: readonly string[],
): boolean => {
  const normalized = normalizeStyleLabel(candidateTag);
  return targetStyles.some((target) => {
    const targetNormalized = normalizeStyleLabel(target);
    return (
      normalized === targetNormalized ||
      normalized.includes(targetNormalized) ||
      targetNormalized.includes(normalized)
    );
  });
};
