import {
  COLLECTION_COMMAND_SET_LIST_PICK_FLOOR,
  COLLECTION_COMMAND_SET_LIST_PICK_MAX,
  COLLECTION_COMMAND_SET_LIST_PICK_MIN,
} from "src/constants/collectionCommandSetList.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import {
  buildCollectionCommandSetListGenerationSchema,
  type CollectionCommandSetListRecommendation,
  type collectionCommandSetListGenerationSchema,
  collectionCommandSetListRecommendationSchema,
} from "src/lib/validation/collectionCommandSetList.schemas";
import { coerceCollectionCommandSetListPickArc } from "src/utils/coerceCollectionCommandSetListPickArc";
import { coerceCollectionCommandSetListRole } from "src/utils/collectionCommandSetListRole";
import type { CollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import { candidateMatchesSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import { normalizeCollectionCommandSetListRolesByPosition } from "src/utils/normalizeCollectionCommandSetListRolesByPosition";

type RawSetListGeneration = ReturnType<
  typeof collectionCommandSetListGenerationSchema.parse
>;

const buildCandidateById = (
  candidates: readonly CollectionCommandSetListCandidate[],
): Map<number, CollectionCommandSetListCandidate> =>
  new Map(candidates.map((candidate) => [candidate.releaseId, candidate]));

const pickMatchesStyleConstraints = ({
  releaseId,
  candidatesById,
  constraints,
}: {
  releaseId: number;
  candidatesById: Map<number, CollectionCommandSetListCandidate>;
  constraints?: CollectionCommandSetListStyleConstraints;
}): boolean => {
  const candidate = candidatesById.get(releaseId);
  if (!candidate) {
    return false;
  }

  if (!constraints) {
    return true;
  }

  return candidateMatchesSetListStyleConstraints(candidate, constraints);
};

const resolveCollectionCommandSetListPickMin = (pickMin?: number): number => {
  const value = pickMin ?? COLLECTION_COMMAND_SET_LIST_PICK_MIN;

  return Math.min(
    Math.max(value, COLLECTION_COMMAND_SET_LIST_PICK_FLOOR),
    COLLECTION_COMMAND_SET_LIST_PICK_MAX,
  );
};

export const sanitizeCollectionCommandSetListRecommendation = ({
  modelGeneration,
  candidates,
  constraints,
  pickMin,
  pickMax = COLLECTION_COMMAND_SET_LIST_PICK_MAX,
}: {
  modelGeneration: RawSetListGeneration;
  candidates: readonly CollectionCommandSetListCandidate[];
  constraints?: CollectionCommandSetListStyleConstraints;
  pickMin?: number;
  pickMax?: number;
}): CollectionCommandSetListRecommendation | null => {
  const enforcedPickMin = resolveCollectionCommandSetListPickMin(pickMin);
  const enforcedPickMax = Math.max(
    Math.min(pickMax, COLLECTION_COMMAND_SET_LIST_PICK_MAX),
    enforcedPickMin,
  );
  const candidatesById = buildCandidateById(candidates);
  const seenIds = new Set<number>();

  const filtered = [...modelGeneration.picks]
    .sort((left, right) => left.position - right.position)
    .filter((pick) => {
      if (seenIds.has(pick.releaseId)) {
        return false;
      }

      if (
        !pickMatchesStyleConstraints({
          releaseId: pick.releaseId,
          candidatesById,
          ...(constraints ? { constraints } : {}),
        })
      ) {
        return false;
      }

      seenIds.add(pick.releaseId);
      return true;
    })
    .map((pick, index) => ({
      releaseId: pick.releaseId,
      position: index + 1,
      role: String(coerceCollectionCommandSetListRole(pick.role)),
      rationale: pick.rationale.trim(),
    }));

  const arcOrdered = coerceCollectionCommandSetListPickArc({
    picks: filtered,
    candidatesById,
    ...(constraints ? { constraints } : {}),
  });

  const ordered = normalizeCollectionCommandSetListRolesByPosition(arcOrdered);

  if (ordered.length < enforcedPickMin || ordered.length > enforcedPickMax) {
    return null;
  }

  const normalized = collectionCommandSetListRecommendationSchema.safeParse({
    setTitle: modelGeneration.setTitle.trim(),
    arcSummary: modelGeneration.arcSummary.trim(),
    suggestedCrateName: modelGeneration.suggestedCrateName.trim(),
    confidenceNotes: modelGeneration.confidenceNotes.trim() || undefined,
    picks: ordered,
  });

  return normalized.success ? normalized.data : null;
};

export const parseCollectionCommandSetListFromLlm = ({
  output,
  candidates,
  constraints,
  pickMin,
  pickMax = COLLECTION_COMMAND_SET_LIST_PICK_MAX,
}: {
  output: unknown;
  candidates: readonly CollectionCommandSetListCandidate[];
  constraints?: CollectionCommandSetListStyleConstraints;
  pickMin?: number;
  pickMax?: number;
}): CollectionCommandSetListRecommendation | null => {
  const enforcedPickMin = resolveCollectionCommandSetListPickMin(pickMin);
  const enforcedPickMax = Math.max(
    Math.min(pickMax, COLLECTION_COMMAND_SET_LIST_PICK_MAX),
    enforcedPickMin,
  );
  const generated = buildCollectionCommandSetListGenerationSchema(
    enforcedPickMin,
    enforcedPickMax,
  ).safeParse(output);
  if (!generated.success) {
    return null;
  }

  return sanitizeCollectionCommandSetListRecommendation({
    modelGeneration: generated.data,
    candidates,
    pickMin: enforcedPickMin,
    pickMax: enforcedPickMax,
    ...(constraints ? { constraints } : {}),
  });
};

const formatTagList = (tags: readonly string[], max = 24): string => {
  if (tags.length === 0) {
    return "";
  }

  if (tags.length <= max) {
    return tags.join(", ");
  }

  return `${tags.slice(0, max).join(", ")} (+${tags.length - max} more)`;
};

export const formatSetListStyleConstraintsForPrompt = (
  constraints: CollectionCommandSetListStyleConstraints,
): string => {
  const { vocabulary } = constraints;
  const lines: string[] = [];

  lines.push(
    `Collection style tags you may use: ${formatTagList(vocabulary.collectionStyleTags)}.`,
  );

  if (vocabulary.collectionGenreTags.length > 0) {
    lines.push(
      `Collection genre tags: ${formatTagList(vocabulary.collectionGenreTags)}.`,
    );
  }

  if (!constraints.requireElectronic) {
    lines.push(
      "Listening or background set — prioritize mood and tags from the user brief over arc novelty; keep energy shifts subtle unless they asked for a peak.",
    );
  }

  if (constraints.requireElectronic) {
    lines.push(
      "This is a DJ/electronic set — only pick releases whose styles/genres match this listener's electronic tags.",
    );
    if (vocabulary.electronicTagsInCollection.length > 0) {
      lines.push(
        `Electronic tags in this collection: ${formatTagList(vocabulary.electronicTagsInCollection)}.`,
      );
    }
    if (vocabulary.nonElectronicTagsInCollection.length > 0) {
      lines.push(
        `Do not use releases tagged as: ${formatTagList(vocabulary.nonElectronicTagsInCollection)}.`,
      );
    }
  }

  if (constraints.primaryStyles.length > 0) {
    lines.push(
      `Dominant sound from the brief: ${constraints.primaryStyles.join(", ")} — most picks should match these tags; vary artists and era within them.`,
    );
  }

  if (constraints.accentStyles.length > 0) {
    lines.push(
      `Accent only (not a new chapter): ${constraints.accentStyles.join(", ")} — at most 2 pick(s) in the whole set, separated by dominant-sound picks; not back-to-back accent picks unless the brief asks for a run.`,
    );
    lines.push(
      "Use role ramp only when the very next pick continues the same build (energy or the same named accent tag). If an accent pick is followed by the dominant sound, role that accent pivot, not ramp.",
    );
    lines.push(
      "rationale must describe this pick only — do not tease ramping into an accent tag unless this pick or the immediate next pick carries that tag.",
    );
  } else if (constraints.includeStyles.length > 0) {
    lines.push(
      `Prefer tags from the brief that appear in this collection: ${constraints.includeStyles.join(", ")}.`,
    );
  }

  if (constraints.excludeStyles.length > 0) {
    lines.push(
      `Excluded collection tags: ${constraints.excludeStyles.join(", ")}.`,
    );
  }

  return lines.join(" ");
};
