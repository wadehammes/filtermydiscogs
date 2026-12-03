import { describe, expect, it } from "@jest/globals";
import type { collectionCommandSetListGenerationSchema } from "src/lib/validation/collectionCommandSetList.schemas";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { collectionCommandSetListGenerationFactory } from "src/tests/factories/CollectionCommandSetListGeneration.factory";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";
import {
  formatSetListStyleConstraintsForPrompt,
  sanitizeCollectionCommandSetListRecommendation,
} from "src/utils/collectionCommandSetListRecommendation";
import { buildCollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import type { z } from "zod";

type RawSetListGeneration = z.infer<
  typeof collectionCommandSetListGenerationSchema
>;

describe("collectionCommandSetListRecommendation", () => {
  it("when picks include unknown release ids, drops them and keeps valid order", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(8);
    const generatedSetList =
      collectionCommandSetListGenerationFactory.withInvalidPick(99);

    const result = sanitizeCollectionCommandSetListRecommendation({
      modelGeneration: generatedSetList,
      candidates,
    });

    expect(result).not.toBeNull();
    expect(result?.picks.map((pick) => pick.releaseId)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(result?.picks[0]?.position).toBe(1);
    expect(result?.picks[0]?.role).toBe("open");
  });

  it("when model returns legacy role words, sanitization coerces to canonical roles", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(8);
    const generatedSetList = {
      ...collectionCommandSetListGenerationFactory.build(),
      picks: [
        {
          releaseId: 1,
          position: 1,
          role: "opener",
          rationale: "Low tempo",
        },
        {
          releaseId: 2,
          position: 2,
          role: "build",
          rationale: "Rising groove",
        },
        {
          releaseId: 3,
          position: 3,
          role: "Peak hour",
          rationale: "Main room",
        },
        {
          releaseId: 4,
          position: 4,
          role: "closer",
          rationale: "Wind down",
        },
        ...collectionCommandSetListPickFactory
          .orderedForReleaseIds([5, 6, 7, 8])
          .map((pick, index) => ({
            ...pick,
            position: index + 5,
          })),
      ],
    };

    const result = sanitizeCollectionCommandSetListRecommendation({
      modelGeneration: generatedSetList as RawSetListGeneration,
      candidates,
    });

    expect(result).not.toBeNull();
    expect(result?.picks.slice(0, 4).map((pick) => pick.role)).toEqual([
      "open",
      "ramp",
      "peak",
      "ramp",
    ]);
    expect(result?.picks.at(-1)?.role).toBe("ramp");
  });

  it("when close is only valid on the last pick, sanitization demotes mid-set close labels", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(4);
    const generatedSetList = collectionCommandSetListGenerationFactory.build({
      picks: [
        collectionCommandSetListPickFactory.build({
          releaseId: 1,
          position: 1,
          role: "open",
        }),
        collectionCommandSetListPickFactory.build({
          releaseId: 2,
          position: 2,
          role: "close",
          rationale: "Mid-set wind down",
        }),
        collectionCommandSetListPickFactory.build({
          releaseId: 3,
          position: 3,
          role: "ramp",
        }),
        collectionCommandSetListPickFactory.build({
          releaseId: 4,
          position: 4,
          role: "close",
        }),
      ],
    });

    const result = sanitizeCollectionCommandSetListRecommendation({
      modelGeneration: generatedSetList,
      candidates,
      pickMin: 4,
      pickMax: 4,
    });

    expect(result?.picks.map((pick) => pick.role)).toEqual([
      "open",
      "ramp",
      "ramp",
      "close",
    ]);
  });

  it("when fewer than minimum valid picks remain, returns null", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(4);
    const generatedSetList =
      collectionCommandSetListGenerationFactory.withTooFewPicks();

    const result = sanitizeCollectionCommandSetListRecommendation({
      modelGeneration: generatedSetList,
      candidates,
    });

    expect(result).toBeNull();
  });

  it("when default minimum is 8, four valid picks returns null", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(8);
    const generatedSetList = collectionCommandSetListGenerationFactory.build({
      picks: collectionCommandSetListPickFactory.orderedForReleaseIds([
        1, 2, 3, 4,
      ]),
    });

    const result = sanitizeCollectionCommandSetListRecommendation({
      modelGeneration: generatedSetList,
      candidates,
    });

    expect(result).toBeNull();
  });

  it("when user asked for four records, four valid picks succeeds", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(4);
    const generatedSetList = collectionCommandSetListGenerationFactory.build({
      picks: collectionCommandSetListPickFactory.orderedForReleaseIds([
        1, 2, 3, 4,
      ]),
    });

    const result = sanitizeCollectionCommandSetListRecommendation({
      modelGeneration: generatedSetList,
      candidates,
      pickMin: 4,
      pickMax: 4,
    });

    expect(result).not.toBeNull();
    expect(result?.picks).toHaveLength(4);
  });

  it("formatSetListStyleConstraintsForPrompt when the brief is not DJ/electronic, includes listening mood-first copy", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(8, {
      styles: ["Ambient"],
      genres: ["Electronic"],
    });
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "Soft ambient vinyl for a quiet dinner",
      candidates,
      facetStyleTags: ["Ambient", "Downtempo"],
    });

    const styleRules = formatSetListStyleConstraintsForPrompt(constraints);

    expect(constraints.requireElectronic).toBe(false);
    expect(styleRules).toContain(
      "Listening or background set — prioritize mood and tags",
    );
  });

  it("formatSetListStyleConstraintsForPrompt when the brief is DJ/electronic, omits listening mood-first copy", () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(8, {
      styles: ["Deep House"],
      genres: ["Electronic"],
    });
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "DJing the club tonight — deep and groovy",
      candidates,
      facetStyleTags: ["Deep House", "House"],
    });

    const styleRules = formatSetListStyleConstraintsForPrompt(constraints);

    expect(constraints.requireElectronic).toBe(true);
    expect(styleRules).toContain("DJ/electronic set");
    expect(styleRules).not.toContain(
      "Listening or background set — prioritize mood and tags",
    );
  });

  it("formatSetListStyleConstraintsForPrompt when collection style tags exceed the cap, truncates the tag list", () => {
    const facetStyleTags = Array.from(
      { length: 25 },
      (_, index) => `Tag${String(index + 1).padStart(2, "0")}`,
    );
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "A quiet evening at home",
      candidates: collectionCommandSetListCandidateFactory.catalog(1, {
        styles: [],
        genres: [],
      }),
      facetStyleTags,
    });

    const styleRules = formatSetListStyleConstraintsForPrompt(constraints);

    expect(styleRules).toContain(
      "Collection style tags you may use: Tag01, Tag02",
    );
    expect(styleRules).toContain("(+1 more)");
    expect(styleRules).not.toContain("Tag25");
  });
});
