export const buildPublicShareIdStaticParams = async (
  loadIds: (limit: number) => Promise<readonly string[]>,
  limit: number,
): Promise<Array<{ id: string }>> => {
  const ids = await loadIds(limit);
  return ids.map((id) => ({ id }));
};
