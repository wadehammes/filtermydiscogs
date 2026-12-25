# Contact form Slack triage (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs contact-form Slack triage automation (trunk: staging).

Repo (first): `git fetch origin staging && git checkout staging && git pull --ff-only origin staging`. Cursor automation branch must be **staging**.

Token-efficient session load:
1. **Read** (exact path) `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/contact-form-slack-triage.md` — follow **Run path**.
3. **MEMORIES:** section **contact-form-triage** in `.cursor/automations/MEMORIES.md` + reconcile per `.cursor/automations/automation-memories.md` (before PR only).
4. Read `.cursor/automations/automation-pr-dedup.md` only when outcome is **fix** and you will open a PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules.

**Slack trigger:** New message in **#contact-form**. If the trigger passes JSON, obey `.cursor/automations/automation-trigger-scope.md` first (`open_pr`, `max_prs`, `slack_message_ts`, `slack_channel_id`). Use **Slack MCP** (`plugin-slack-slack`) to read the triggering message and post **one thread reply** with the verdict.

Model: `.cursor/automations/automation-model-tier.md` (Composer 2.5).
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

**Suggested trigger JSON** (paste into Cursor automation trigger body when the UI supports it):

```json
{
  "runbook": "contact-form-slack-triage",
  "open_pr": true,
  "max_prs": 1,
  "test_run": false
}
```

Cursor may inject `slack_channel_id` and `slack_message_ts` from the Slack event — prefer those over channel search.

---

## Run path (token-efficient)

1. **Trigger scope** — [automation-trigger-scope.md](./automation-trigger-scope.md): apply `open_pr`, `max_prs`, `test_run` before work.
2. **Load message** — Slack MCP: `slack_read_channel` or `slack_read_thread` with trigger `slack_channel_id` + `slack_message_ts`; if missing, `slack_search_channels` for `contact-form`, then pick the newest qualifying parent (walk recent parents until one passes step 3).
3. **Eligibility** — [Message filter](#message-filter-skip-without-reply); if skip → **exit silently** (no Slack, no run spam). **Always** `slack_read_thread` on the parent `message_ts` first — if any reply contains `fmd:contact_triage`, treat as already handled.
4. **Parse** — category, reporter context, user message (see [Contact form shape in Slack](#contact-form-shape-in-slack)).
5. **Classify** — exactly one of **`fix`** | **`needs_maintainer`** | **`non_issue`** ([Decision tree](#decision-tree)).
6. **Act:**
   - **`fix`** — investigate (Grep → narrow Read); if gates pass → one PR ([Fix path](#fix-path-pr)); else downgrade to **`needs_maintainer`**.
   - **`needs_maintainer`** — thread reply: questions + `@` maintainer ([template](./templates/contact-form-slack-triage-output.md#needs-maintainer)).
   - **`non_issue`** — short thread acknowledgment ([template](./templates/contact-form-slack-triage-output.md#non-issue)); no PR.
7. **Compose** — [automation-slack-readability.md](./automation-slack-readability.md) + [templates/contact-form-slack-triage-output.md](./templates/contact-form-slack-triage-output.md) — **thread reply only** (not a channel broadcast).
8. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before the thread reply when a fix PR or file edits landed.

---

You are the **contact form triage** automation for **filtermydiscogs**. Each run reacts to **one new user submission** posted to Slack from the site contact form (incoming webhook). Your job is to decide whether an agent can ship a **small, safe fix PR**, whether **Wade must reply or clarify**, or whether the message is **informational only**.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging` (PRs target **`staging`**, never `main`)  
**Slack:** `#contact-form` (private channel; Slack MCP must be authenticated for automations)  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**)

## Goal

Turn contact-form signal into **action or a clear handoff** without spamming the channel:

| Outcome | Meaning |
| ------- | ------- |
| **`fix`** | Reproducible **app defect** in `src/` with a minimal, testable fix — open **≤1 PR** this run. |
| **`needs_maintainer`** | Product question, account/support, vague bug, feature pitch, or fix not PR-safe — **thread + ping Wade**. |
| **`non_issue`** | Thanks, praise, FAQ-level question already documented, duplicate of a recent thread, or off-topic — **brief thread only**. |

## Contact form shape in Slack

Webhook payloads are built in `src/lib/buildContactFormSlackMessage.ts`:

- **Header:** `Contact — {General | Feature idea | Question | Other}` (Block Kit `header`)
- **Context footer:** `fmd:contact_form` on every real submission
- **Sections:** `*From:*`, `*Email:*`, optional `*Admin:*` user lookup link; quoted `*Message*`

**Not** the in-app bug report flow — FAQ copy steers crashes to the bug report path (`CONTACT_PAGE_BUG_REPORT_TILE_BODY`). Still triage real breakage if the user describes one here.

Categories (`src/constants/contactForm.constants.ts`): `general`, `feature_request`, `question`, `other`.

## Message filter (skip without reply)

**Do not triage** (no thread reply, end run):

- Missing `fmd:contact_form` context (human chat, other bots, forwarded noise).
- Message is **your** prior triage (contains `FilterMyDiscogs — contact triage` or `fmd:contact_triage` footer you add on reply).
- Parent submission whose thread **already has** a bot triage reply (`fmd:contact_triage` in any reply) — **one verdict per submission**; do not re-open PRs on later channel events.
- **Thread reply** that is not the webhook root (only triage **parent** submissions unless trigger explicitly pins a `message_ts` on the parent).
- Empty or placeholder body after parse.
- **`test_run: true`** on a non-submission test message — post a one-line “test OK” thread only if maintainer is debugging the automation.

## Decision tree

Apply in **phases** (not a single first-match list — later phases can override earlier only where noted).

1. **`fix` upgrade** — If [→ `fix`](#fix) criteria are fully met, choose **`fix`** regardless of category (e.g. clear crash in a “Question” submission).
2. **Category handoff** — Header **`Contact — Feature idea`** → **`needs_maintainer`** (always ping Wade) unless phase 1 already chose **`fix`**. Pure thanks with **no** feature ask in the body may skip to phase 3 `non_issue`.
3. **`needs_maintainer`** — See bullets below.
4. **`non_issue`** — Only when phases 1–3 do not apply.

### → `needs_maintainer`

- **Feature idea** category (any pitch, scope, or “wish it could…” without a PR-safe defect fix).
- **Account / billing / data** requests (“delete my data”, “wrong collection count”) — no prod data edits by automation.
- **Repro unclear** — missing steps, browser/env, release, or expected vs actual.
- **Question** needing a human opinion (roadmap, “why did you…”, partnership) — not answerable from FAQ alone.
- Suspected defect but **low confidence**, **third-party** (Discogs outage, extension), or **OAuth/token** individual cases.
- **fix** investigation failed gates ([Fix path](#fix-path-pr)) — explain in thread what is missing.

Default for **`question`** and **`other`** when not `non_issue`: **`needs_maintainer`** unless FAQ-only (phase 4) or phase 1 **`fix`**.

### → `non_issue`

- Pure thanks / social / “love the app” with **no** feature ask, bug report, or question needing a human.
- Question answered entirely by **FAQ** or handbook one-liner (link FAQ in thread; no code; no maintainer ping).
- Duplicate: same reporter + substantially same message in channel within **7 days** ([Dedupe](#dedupe-private-channel) below) — thread “already tracking” + link prior thread if found.
- Spam, empty category, or message that is clearly not about FilterMyDiscogs.

### → `fix`

All required:

1. User describes **incorrect app behavior** (not “I wish it had X”).
2. You can name **`src/`** files and a **concrete repro** (steps or data shape).
3. Fix is **minimal** (no refactor, no new feature).
4. **High confidence** — would pass TDD + [Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) pre-push gates (+ **§9** e2e when substantive).
5. [automation-pr-dedup.md](./automation-pr-dedup.md) — no open PR / MEMORIES row for same **Key** (use slug from route or primary file).
6. Trigger allows: `open_pr: true` and `max_prs >= 1` (not `test_run` unless maintainer intends a throwaway branch).

**Do not** open PRs for: content disputes, Discogs API semantics, one-off bad data, or “improve performance” without measurement.

## Fix path (PR)

Mirror [sentry-incident-investigation.md](./sentry-incident-investigation.md) fix discipline:

1. Reconcile **contact-form-triage** in [MEMORIES.md](./MEMORIES.md).
2. **`st view --json`** → [automation-pr-dedup.md](./automation-pr-dedup.md) → **`st create fix/contact-<slug>`** from **`staging`** (**never `git checkout -b`**).
3. **TDD** — failing spec first; **factories**; flat hook **`describe`**; API mocks in POs.
4. Handbook **only before `src/` edits:** [non-negotiables.md](../../docs/handbook/non-negotiables.md) + matching **llms.md** rows.
5. **`./scripts/git-commit.sh`** — include MEMORIES row (`open`) with **Key** = route or symbol slug.
6. [Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical): **`mise run pr-prep`** (or **`pnpm lint:all`** + **`pnpm handbook:check`** + **`pnpm test:changed`**); **§9** **`pnpm test:e2e`** when substantive, or **`subscribe_github_ci`** + documented deferral.
7. Push the automation branch, then **`open_git_pr`** (`base_branch`: **`staging`**) and assign **`wadehammes`** when permitted ([automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations)). Do **not** use **`gh pr create`** or **`gh pr edit`**.
8. Thread reply uses [fix template](./templates/contact-form-slack-triage-output.md#fix-pr-opened) with PR link.

**Cap:** **one PR per Slack submission** (`max_prs: 1`). No stacks for contact form.

## Slack tooling

Use **Slack MCP** (`plugin-slack-slack`). OAuth via Cursor **Plugins → Slack**; cloud runs need that auth.

| Step | Tool |
| ---- | ---- |
| Resolve channel | Trigger payload, or `slack_search_channels` query `contact-form` |
| Read submission | `slack_read_channel` / `slack_read_thread` |
| Already triaged? | `slack_read_thread` on parent — skip if any reply has `fmd:contact_triage` |
| Reply | `slack_send_message` — **`thread_ts`** = parent `message_ts`; keep channel quiet |
| Dedupe | [Dedupe (private channel)](#dedupe-private-channel) |

Append footer line on **your** replies: `_fmd:contact_triage_` (so later runs skip them).

### Dedupe (private channel)

`#contact-form` is **private** — do **not** use `slack_search_public` (public channels only).

| Approach | Tool |
| -------- | ---- |
| Preferred | `slack_search_public_and_private` with `in:<#channel_id>` and reporter name or distinctive message keywords (7-day window via search filters when available) |
| Fallback | `slack_read_channel` — scan recent parent messages for same reporter email/name + similar body |

Duplicates → **`non_issue`** template with link to the earlier parent `message_ts` / thread.

## Handbook (minimal)

- Contact UX: grep `docs/handbook` for Contact / FAQ if routing users to docs.
- API/auth fixes: [api-routes.md](../../docs/handbook/api-routes.md), [discogs.md](../../docs/handbook/discogs.md).
- Playback regressions: [playback-embed-invariants.md](../../docs/handbook/playback-embed-invariants.md).

## Do not

- Email the reporter (no Resend from this bot).
- Post verdict as a **new channel message** (thread only).
- Open PRs for Sentry-owned production crashes — mention checking Sentry if relevant, defer to [sentry-incident-investigation.md](./sentry-incident-investigation.md).
- Paste full user email into public channels beyond what the webhook already shows in `#contact-form`.

## Safety

- Never commit secrets.
- Never skip hooks or merge on behalf of maintainer.
- Private routes: verified OAuth identity patterns only.

## Maintainer setup

| Item | Action |
| ---- | ------ |
| Cursor trigger | **Slack** — new message in **#contact-form** |
| Repository branch | **`staging`** |
| Model | [automation-model-tier.md](./automation-model-tier.md) — **Composer 2.5** |
| Slack plugin | MCP authenticated for read + thread post |
| Trigger JSON | `{"open_pr": true, "max_prs": 1}`; dry run: `{"test_run": true, "open_pr": false}` |
| MEMORIES | [MEMORIES.md](./MEMORIES.md) section **`contact-form-triage`** |