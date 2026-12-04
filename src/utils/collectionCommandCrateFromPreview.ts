import type { DiscogsRelease } from "src/types";

const isReleaseAlreadyInCrateError = (error: unknown): boolean =>
  error instanceof Error && error.message.includes("409");

export const addCollectionCommandReleasesToCrate = async ({
  crateId,
  releases,
  addReleaseToCrate,
  onReleaseProcessed,
}: {
  crateId: string;
  releases: readonly DiscogsRelease[];
  addReleaseToCrate: (
    crateId: string,
    release: DiscogsRelease,
  ) => Promise<unknown>;
  onReleaseProcessed?: (processed: number, total: number) => void;
}): Promise<number> => {
  let addedCount = 0;
  const total = releases.length;

  await releases.reduce(async (previous, release, index) => {
    await previous;

    if (!release) {
      return;
    }

    try {
      await addReleaseToCrate(crateId, release);
      addedCount += 1;
    } catch (error) {
      if (!isReleaseAlreadyInCrateError(error)) {
        throw error;
      }
    }

    onReleaseProcessed?.(index + 1, total);
  }, Promise.resolve());

  return addedCount;
};
