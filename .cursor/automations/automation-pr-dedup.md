# Automation: check open PRs before creating one

Shared policy for **every Cursor automation** (and interactive agents doing the same bot work) that might **`st create`**, **`st add`**, or open a new pull request.

**Trunk:** `staging`. **Repo:** `wadehammes/filtermydiscogs`.

**MEMORIES:** Before step 1 below, reconcile your runbook’s section in [MEMORIES.md](./MEMORIES.md) ([automation-memories.md](./automation-memories.md)) — skip duplicate work when a row is **`open`**. Interactive agents use section **`agent`** (and matching keys in other sections) the same way.

## When this applies

Run the checklist **after** you have a concrete fix or test plan and **before** `st init` / `st create` / `st add` / the first commit on a new automation branch. Also run it **before** each additional PR in a multi-PR automation run ([test-coverage.md](./test-coverage.md)).

Does **not** apply to updating a PR the **same run** already opened on an earlier step in that run.

## Multi-PR runs: stack in one chain

When **`max_prs` > 1** (e.g. [test-coverage.md](./test-coverage.md)), open **one dependent stack** in that run — gap/layer #1 from **`staging`**, then **`st add <next>`** after each commit. Do **not** return to **`st checkout staging`** between layers to open sibling PRs (maintainer merges via GitHub **stack** UI). After each layer, push and open/update the PR with **`open_git_pr`** ([Open or update a PR](#open-or-update-a-pr-automations)). Single-PR runbooks (`max_prs: 1`) still bottom out on **`staging`** only.

## Checklist (mandatory)

1. **`git fetch origin staging`** (if not already fresh).
2. **List open PRs targeting `staging`:**
   ```bash
   gh pr list --base staging --state open --limit 100 \
     --json number,title,headRefName,url,labels,body
   ```
3. **Search by symptom** (use one or more; empty result is fine):
   - **Sentry:** `gh pr list --base staging --state open --search "FMD-NEXTJS-"` or search the short id / `Fixes FMD-NEXTJS-…` string from your issue.
   - **Dependabot / audit:** `gh search prs --repo wadehammes/filtermydiscogs --state open "GHSA-"` or the advisory id in title/body.
   - **Files / area:** `gh pr list --base staging --state open --search "<dirname-or-symbol>"` (e.g. route path, hook name, handbook chapter).
4. **Scan stacks** when overlap is plausible:
   ```bash
   st view --json
   ```
   When `st` is unavailable, use PR bodies that link **`github.com/.../stack/`** or dependent PR chains from `gh pr list` titles (“stack”, layer names).
5. **Decide:**
   | Situation | Action |
   | --------- | ------ |
   | Open PR clearly covers the **same root cause** (same Sentry issue, same GHSA, same handbook/Fallow cluster, same file/route) | **Do not** open a duplicate. Note in Slack/run summary: *Deferred — covered by #NNN* with link. Optionally **`gh pr comment NNN`** with your investigation digest if it adds signal. |
   | Open PR is **related but incomplete** (same area, different fix) | **Do not** open a parallel PR off `staging`. Comment on #NNN or ask in run summary for human stack coordination (`st add` on existing branch is **human/automation-owner** only — never force-push another author’s branch). |
   | No matching open PR | Proceed with **`st`** workflow per runbook. |
   | Uncertain overlap | **Default defer:** no new PR; list candidate PR URLs in the run summary for maintainer review. |

## What counts as “already covered”

- PR title/body mentions the same **`Fixes FMD-NEXTJS-*`**, **`GHSA-*`**, or **`closes #issue`** you planned to fix.
- PR diff (from `gh pr diff NNN` or GitHub) touches the same **`src/`** modules you identified and addresses the same failure mode.
- A **stack tip** PR already open for the same feature/fix line (bottom layer may match even if tip PR title differs).
- **Weekly/test automation:** an open PR added specs for the same merged commit SHA or same `src/**` file you queued — skip that file in this run’s PR budget.

## Run summary (required when deferring)

Include:

- What you **would** have fixed.
- **Existing PR(s):** `#number` + URL + one-line why they overlap.
- **Next step:** wait for merge, or maintainer extends stack.

## Open or update a PR (automations)

Cursor automations **create and refresh PRs with the configured `open_git_pr` tool**. Do **not** open a PR with **`gh pr create`**, **`gh pr edit`**, or **`st ss --auto`**. The GitHub CLI integration token often cannot create PRs (`403 Resource not accessible by integration`).

1. Finish commits on the stack layer (`./scripts/git-commit.sh`).
2. Push the branch that holds the work. Prefer the run’s **automation branch** when that is the designated PR head; otherwise push the current stack branch (`git push -u origin HEAD`).
3. Call **`open_git_pr`** with **`title`**, **`description`** (repo PR template), **`branch`**, and **`base_branch`: `staging`**. If a PR already exists for that head, the tool updates it.
4. Assign **`wadehammes`** when the token allows it ([After open or update](#after-open-or-update-automations--assign-maintainer)). If assign fails, note it in the Slack/run summary.
5. **`gh`** stays **read-only** for automations: `gh pr list`, `gh pr view`, `gh pr diff`, `gh pr checks`. Do not use it to create or edit PRs.
6. **Bugbot comments** — follow [automation-session-start.md → Bugbot PR comments](./automation-session-start.md#bugbot-pr-comments-mandatory-after-every-opened-pr): subscribe to the PR, wait for Bugbot, verify each finding, implement confirmed ones. Local simplify/Bugbot is not a substitute.

Interactive **`/create-pr`** sessions still follow [create-pr/SKILL.md](../skills/create-pr/SKILL.md) (`st ss --auto` + `gh pr edit`).

## After open or update (automations — assign maintainer)

Every **automation** that opens or refreshes a PR with **`open_git_pr`** must assign the maintainer **after** title/body are set (same step as [create-pr/SKILL.md](../skills/create-pr/SKILL.md) §4).

| Field | Value |
| ----- | ----- |
| **Assignee** | `wadehammes` |

Use the explicit login — **not** `@me`. Scheduled Cloud Agents may authenticate as a bot; `@me` would assign the wrong account.

```bash
pr="$(gh pr view --head "$(git branch --show-current)" --json number -q .number 2>/dev/null || true)"
if [ -z "$pr" ]; then
  pr="$(gh pr view --json number -q .number 2>/dev/null || true)"
fi
if [ -n "$pr" ]; then
  gh pr edit "$pr" --add-assignee wadehammes
fi
```

- **Multi-PR runs** ([test-coverage.md](./test-coverage.md)): run this after **each** successful **`open_git_pr`** for the branch you just pushed.
- **Interactive `/create-pr`:** same assignee when the user wants bot PRs on their queue; skip only if they say not to assign.

Failures (assignee not permitted): note in the Slack/run summary; do not fail the whole automation.

## Related

- [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents)
- [maintainer-locale.md](./maintainer-locale.md) (assignee + ET locale)
- [stacked-prs/SKILL.md](../skills/stacked-prs/SKILL.md)
- [create-pr/SKILL.md](../skills/create-pr/SKILL.md) (interactive **`/create-pr`**)