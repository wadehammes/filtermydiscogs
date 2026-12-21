import { randomUUID } from "node:crypto";
import { HttpResponse, http } from "msw";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { cratesResponseFactory } from "src/tests/factories/CratesResponse.factory";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { buildDefaultCrateApiFixtures } from "src/tests/fixtures/defaultCrateApiFixtures";
import { applyE2eCrateLayoutPut } from "src/tests/msw/e2eCrateLayoutPut";
import type { DiscogsRelease } from "src/types";
import type {
  CrateLayoutPutRequest,
  CrateWithCount,
} from "src/types/crate.types";

export function createDefaultCrateApiHandlers(options?: {
  releases?: DiscogsRelease[];
}) {
  const fixtures = buildDefaultCrateApiFixtures(options);
  const { defaultCrate, defaultCrateWithCount } = fixtures;
  const crateDetail = fixtures.crateDetail;
  const collectionReleases = options?.releases ?? [];
  const crates: CrateWithCount[] = [defaultCrateWithCount];

  const buildCratesListResponse = () =>
    cratesResponseFactory.withCrates([...crates]);
  const membershipByInstance = new Map<string, string[]>();

  for (const release of collectionReleases) {
    membershipByInstance.set(String(release.instance_id), [
      ...fixtures.membership.crateIds,
    ]);
  }

  const membershipResponse = (instanceId: string) => ({
    crateIds: membershipByInstance.get(instanceId) ?? [],
  });

  return [
    http.get("/api/crates", ({ request }) => {
      const url = new URL(request.url);
      const list = buildCratesListResponse();

      if (url.searchParams.get("all") === "true") {
        return HttpResponse.json({
          data: list.crates,
          pagination: {
            page: 1,
            pageSize: 100,
            total: list.crates.length,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        });
      }

      return HttpResponse.json(list);
    }),
    http.post("/api/crates", async ({ request }) => {
      const body = (await request.json()) as { name?: string };
      const name = body.name?.trim() ?? "";

      if (!name) {
        return HttpResponse.json(
          { error: "Crate name is required" },
          {
            status: 400,
          },
        );
      }

      const duplicate = crates.some((crate) => crate.name === name);
      if (duplicate) {
        return HttpResponse.json(
          { error: "A crate with this name already exists" },
          { status: 409 },
        );
      }

      const newCrate = crateFactory.build({
        id: randomUUID(),
        name,
        is_default: false,
        user_id: defaultCrate.user_id,
      });
      const crateWithCount = crateWithCountFactory.fromCrate(newCrate, {
        releaseCount: 0,
      });

      crates.push(crateWithCount);

      return HttpResponse.json({ crate: newCrate }, { status: 201 });
    }),
    http.get("/api/crates/:crateId", ({ params }) => {
      const crateId = String(params.crateId);

      if (crateId === defaultCrate.id) {
        return HttpResponse.json(crateDetail);
      }

      return HttpResponse.json(
        crateWithReleasesResponseFactory.empty(
          crateFactory.build({ id: crateId }),
        ),
      );
    }),
    http.get("/api/crates/membership/:instanceId", ({ params }) =>
      HttpResponse.json(membershipResponse(String(params.instanceId))),
    ),
    http.put(
      "/api/crates/membership/:instanceId",
      async ({ params, request }) => {
        const instanceId = String(params.instanceId);
        const body = (await request.json()) as { crateIds?: string[] };
        const crateIds = body.crateIds ?? [];

        membershipByInstance.set(instanceId, [...crateIds]);

        return HttpResponse.json({ success: true, crateIds });
      },
    ),
    http.post("/api/crates/:crateId/releases", async ({ params, request }) => {
      const crateId = String(params.crateId);
      const release = (await request.json()) as DiscogsRelease;
      const instanceId = String(release.instance_id);
      const crateIds = new Set(membershipByInstance.get(instanceId) ?? []);

      crateIds.add(crateId);
      membershipByInstance.set(instanceId, [...crateIds]);

      return HttpResponse.json({ success: true });
    }),
    http.delete("/api/crates/:crateId/releases/:releaseId", ({ params }) => {
      const crateId = String(params.crateId);
      const releaseId = String(params.releaseId);
      const crateIds = new Set(membershipByInstance.get(releaseId) ?? []);

      crateIds.delete(crateId);
      membershipByInstance.set(releaseId, [...crateIds]);

      return HttpResponse.json({ success: true });
    }),
    http.put("/api/crates/:crateId", async ({ params, request }) => {
      const crateId = String(params.crateId);

      if (crateId !== defaultCrate.id) {
        return HttpResponse.json({ error: "Crate not found" }, { status: 404 });
      }

      const body = (await request.json()) as {
        name?: string;
        is_default?: boolean;
        private?: boolean;
        packed_enabled?: boolean;
        notes?: string | null;
      };

      if (body.name !== undefined) {
        crateDetail.crate.name = body.name;
      }
      if (body.is_default !== undefined) {
        crateDetail.crate.is_default = body.is_default;
      }
      if (body.private !== undefined) {
        crateDetail.crate.private = body.private;
      }
      if (body.packed_enabled !== undefined) {
        crateDetail.crate.packed_enabled = body.packed_enabled;
      }
      if (body.notes !== undefined) {
        crateDetail.crate.notes = body.notes;
      }

      const listCrate = crates.find((crate) => crate.id === crateId);
      if (listCrate) {
        if (body.name !== undefined) {
          listCrate.name = body.name;
        }
        if (body.is_default !== undefined) {
          listCrate.is_default = body.is_default;
        }
        if (body.private !== undefined) {
          listCrate.private = body.private;
        }
        if (body.packed_enabled !== undefined) {
          listCrate.packed_enabled = body.packed_enabled;
        }
      }

      crateDetail.crate.updated_at = new Date();

      return HttpResponse.json({ crate: crateDetail.crate });
    }),
    http.patch(
      "/api/crates/:crateId/releases/:releaseId",
      async ({ params, request }) => {
        const crateId = String(params.crateId);
        const releaseId = String(params.releaseId);

        if (crateId !== defaultCrate.id) {
          return HttpResponse.json(
            { error: "Crate not found" },
            { status: 404 },
          );
        }

        const body = (await request.json()) as { found?: boolean };
        if (typeof body.found !== "boolean") {
          return HttpResponse.json(
            { error: "found must be a boolean" },
            { status: 400 },
          );
        }

        const releaseItem = crateDetail.releases.find(
          (item) => String(item.release.instance_id) === releaseId,
        );

        if (!releaseItem) {
          return HttpResponse.json(
            { error: "Release not found in crate" },
            { status: 404 },
          );
        }

        const foundAt = body.found ? new Date().toISOString() : null;
        releaseItem.found_at = foundAt;

        return HttpResponse.json({
          success: true,
          found_at: foundAt,
        });
      },
    ),
    http.put("/api/crates/:crateId/layout", async ({ params, request }) => {
      const crateId = String(params.crateId);

      if (crateId !== defaultCrate.id) {
        return HttpResponse.json({ error: "Crate not found" }, { status: 404 });
      }

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return HttpResponse.json(
          { error: "Invalid request body" },
          {
            status: 400,
          },
        );
      }

      const items = (body as CrateLayoutPutRequest | null)?.items;
      if (!Array.isArray(items)) {
        return HttpResponse.json(
          { error: "Invalid request body" },
          {
            status: 400,
          },
        );
      }

      const applied = applyE2eCrateLayoutPut(items, crateDetail.releases);
      if ("error" in applied) {
        return HttpResponse.json({ error: applied.error }, { status: 400 });
      }

      crateDetail.releases = applied.releases;
      crateDetail.markers = applied.markers;

      return HttpResponse.json({
        success: true,
        releases: crateDetail.releases,
        markers: crateDetail.markers,
      });
    }),
  ];
}
