-- CreateTable
CREATE TABLE "collection_command_feedback" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "mode" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "output_snapshot_version" INTEGER NOT NULL DEFAULT 1,
    "output_snapshot" JSONB NOT NULL,
    "release_id" INTEGER,
    "pick_position" INTEGER,
    "pick_role" TEXT,
    "pick_rationale" TEXT,
    "details" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_command_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "collection_command_feedback_user_id_created_at_idx" ON "collection_command_feedback"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "collection_command_feedback" ADD CONSTRAINT "collection_command_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("discogs_user_id") ON DELETE CASCADE ON UPDATE CASCADE;