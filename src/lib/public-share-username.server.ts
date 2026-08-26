import { orm } from "src/lib/db";

export const resolvePublicShareUsername = async (
  ownerUserId: number,
  storedUsername: string | null | undefined,
): Promise<string | null> => {
  const trimmedStored = storedUsername?.trim() ?? "";

  if (trimmedStored) {
    return trimmedStored;
  }

  const owner = await orm.Users.where({ discogsUserId: ownerUserId })
    .select("username")
    .first();

  const trimmedOwner = owner?.username?.trim() ?? "";

  return trimmedOwner || null;
};
