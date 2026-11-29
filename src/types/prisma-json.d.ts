import type { CollectionCommandFeedbackOutputSnapshot } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { UserPreferencesJson } from "src/types/userPreferences.types";

declare global {
  namespace PrismaJson {
    type UserPreferences = UserPreferencesJson;
    type CollectionCommandFeedbackOutputSnapshot =
      CollectionCommandFeedbackOutputSnapshot;
  }
}
