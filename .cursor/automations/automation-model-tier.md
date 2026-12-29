# Cloud Agent model (Composer 2.5 only)

**Applies to:** every **Cursor Cloud Agent** run for this repo — scheduled **Automations**, **mobile/desktop** cloud tasks, coordinator sessions, and **worker** agents spawned from them. Interactive **Herdr** / local `agent` panes: [maintainer-cursor-settings.md](../prompts/maintainer-cursor-settings.md).

**Policy:** Use **Composer 2.5** only — for every coordinator session, automation, and worker. **Never** third-party models (Claude/Sonnet/Opus, GPT, Gemini, etc.). **Never** Grok on repo agent work either (Grok is first-party in Cursor billing but **out of scope** for filtermydiscogs). Do **not** pass another `model` when spawning workers (`CreateAgent` / subagents).

**Billing vs policy:** On legacy Ultra, **Grok Models** meter = first-party (Grok + Composer). **Other Models** meter = third-party API models only. This repo’s rule is stricter than billing: **Composer 2.5 only**, so neither third-party nor Grok cloud runs are acceptable here.

**Why:** One model keeps behavior and runbooks predictable (**Run path**, [templates/](./templates/), [automation-session-start.md](./automation-session-start.md)). Third-party models also drain the **Other Models** included pool — disallow them entirely.

**Not configurable in git:** `.cursor/environment.json` has **no** `model` field. Model comes from **Cursor dashboard defaults**, **per-automation UI**, or **per-run** picker / API. Repo policy lives here and in [automation-session-start.md](./automation-session-start.md).

## Maintainer — Cursor dashboard (do this first)

1. **Cloud Agents → Settings** (team or user): set **Default model** to **Composer 2.5**. New cloud tasks inherit this when the picker is left unset.
2. **Cursor → Automations**: on **each** job, set **Model → Composer 2.5** (re-save after edits; UI can drift).
3. **Spot-check:** recent runs whose `originalModelName` is not `composer-2.5` / `composer-2.5-fast` → fix the automation or default above. (`composer-2.5-fast` is still Composer 2.5 — acceptable.)

## Automations checklist

Cross-check [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents):

| Automation | Runbook | Model |
| ---------- | ------- | ----- |
| Sentry feedback digest | [sentry-feedback-digest.md](./sentry-feedback-digest.md) | **Composer 2.5** |
| Release readiness | [release-readiness-brief.md](./release-readiness-brief.md) | **Composer 2.5** |
| Post-merge smoke advisor | [post-merge-staging-smoke.md](./post-merge-staging-smoke.md) | **Composer 2.5** |
| Morning production brief | [morning-production-health-brief.md](./morning-production-health-brief.md) | **Composer 2.5** |
| Weekly ops health | [weekly-ops-health.md](./weekly-ops-health.md) | **Composer 2.5** |
| Handbook/Fallow drift | [handbook-fallow-drift.md](./handbook-fallow-drift.md) | **Composer 2.5** |
| PR stack hygiene | [pr-stack-hygiene.md](./pr-stack-hygiene.md) | **Composer 2.5** |
| Sentry incident investigation | [sentry-incident-investigation.md](./sentry-incident-investigation.md) | **Composer 2.5** |
| Test coverage | [test-coverage.md](./test-coverage.md) | **Composer 2.5** |
<<<<<<< HEAD
| Nightly E2E suite | [nightly-e2e-suite.md](./nightly-e2e-suite.md) | **Composer 2.5** |
=======
| Deep bug scan | [deep-bug-scan.md](./deep-bug-scan.md) | **Composer 2.5** |
| Contact form Slack triage | [contact-form-slack-triage.md](./contact-form-slack-triage.md) | **Composer 2.5** |
>>>>>>> 0c34eb73 (docs(agents): enforce Composer 2.5 on all cloud agent runs)

## Rules (agents in cloud runs)

1. **Coordinator** sessions must run as **Composer 2.5** — if you are not Composer 2.5, stop and tell the maintainer to fix dashboard/automation model settings (do not “work around” with a different model).
2. **`CreateAgent` / workers:** omit `model` so workers inherit **Composer 2.5**, or pass only `composer-2.5` (never Grok/Sonnet/Opus/GPT ids).
3. **`.cursor/agents/` reviewers:** frontmatter pins `composer-2.5` — do not override when invoking reviewers.
4. **Do not** change the automation model to work around a thin runbook — extend the runbook or trigger JSON ([automation-trigger-scope.md](./automation-trigger-scope.md)) instead.
5. **Split runs** (e.g. morning brief Slack-only, then a separate [sentry-incident-investigation.md](./sentry-incident-investigation.md)) still use **Composer 2.5** on both.
6. **MCP:** model choice does not replace bounded queries in [automation-session-start.md](./automation-session-start.md).
7. **Bugbot** on GitHub PRs is a separate product — not governed here.

When you add a new runbook, default its automation to **Composer 2.5** and add a row to the table above.