import { and } from "@prisma/orm-postgres/orm-client";
import { orm } from "src/lib/db";

export type PublicCrateRow = {
  userId: number;
  id: string;
  name: string;
  username: string | null;
  isDefault: boolean;
  private: boolean;
  createdAt: string;
  updatedAt: string;
};

export const findPublicCrateById = async (
  crateId: string,
): Promise<PublicCrateRow | null> => {
  const crates = await orm.Crates.where((crate) =>
    and(crate.id.eq(crateId), crate.private.eq(false)),
  )
    .select(
      "userId",
      "id",
      "name",
      "username",
      "isDefault",
      "private",
      "createdAt",
      "updatedAt",
    )
    .orderBy((crate) => crate.updatedAt.desc())
    .limit(2)
    .all();

  if (crates.length > 1) {
    console.warn(
      JSON.stringify({
        event: "public_crate_ambiguous_id",
        crateId,
        matchCount: crates.length,
      }),
    );
  }

  return crates[0] ?? null;
};

export const listPublicCrateIdsFrom = async (
  crateIds: readonly string[],
): Promise<string[]> => {
  const uniqueIds = [...new Set(crateIds)];

  if (uniqueIds.length === 0) {
    return [];
  }

  const crates = await orm.Crates.where((crate) => crate.id.in(uniqueIds))
    .where({ private: false })
    .select("id")
    .all();

  return crates.map((crate) => crate.id);
};
