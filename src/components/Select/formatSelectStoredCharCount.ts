export const formatSelectStoredCharCount = (count: number): string => {
  return `(${count} ${count === 1 ? "char" : "chars"})`;
};
