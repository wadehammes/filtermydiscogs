export const resolveCollectionCommandReportPrompt = ({
  query,
  previewSourcePrompt,
}: {
  query: string;
  previewSourcePrompt: string | null;
}): string => query.trim() || previewSourcePrompt?.trim() || "";
