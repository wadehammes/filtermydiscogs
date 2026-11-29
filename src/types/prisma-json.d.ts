import type { CollectionCommandFeedbackOutputSnapshot as CollectionCommandFeedbackOutputSnapshotType } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { UserPreferencesJson } from "src/types/userPreferences.types";

declare global {
  namespace PrismaJson {
    type UserPreferences = UserPreferencesJson;
    type CollectionCommandFeedbackOutputSnapshot =
      CollectionCommandFeedbackOutputSnapshotType;
  }
}
