---

description: Handbook review, push stack with st, set PR title and body via gh (no paste-only).
argument-hint: "[optional: skip handbook-review if already done]"
---

Run the **[create-pr](../../.cursor/skills/create-pr/SKILL.md)** workflow on the current branch.

1. **`st view --json`**
2. **`/handbook-review`** (or `$ARGUMENTS` = `skip-review` only when the user already ran handbook-review this session and said to skip)
3. Fix blocking findings + **`pnpm lint:all`** if needed
4. Draft title/body from the branch diff
5. **`st ss --auto`**
6. **`gh pr edit`** (or **`gh pr create`**) with title and body — **execute on GitHub**, do not paste-only
7. **`gh pr checks <number> --watch --fail-fast`** — on failure, **`gh run view --log-failed`**, fix, push, re-watch until green or blocked
8. Read GitHub **Bugbot** review comments, verify each finding, and implement confirmed ones

Return the PR URL and CI status (not “CI is running” alone if you can fix failures).
