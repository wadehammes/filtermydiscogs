# Automation model (Cursor Cloud Agents)

**Applies to:** Cursor **Cloud Agent** / scheduled automation **model** picker — not interactive IDE sessions ([maintainer-cursor-settings.md](../prompts/maintainer-cursor-settings.md)).

**Policy:** Use **Composer 2.5** for **every** scheduled automation in this repo (digest, ops report, and fix runbooks). Do not pick Sonnet, Opus, GPT, or other tiers in the Cursor automation UI unless you deliberately opt out for a one-off experiment.

**Why:** One model keeps behavior and cost predictable; runbooks already bound work (**Run path**, [templates/](./templates/), [automation-session-start.md](./automation-session-start.md) MCP limits). A separate “higher model for fix bots” tier is **not** the default here.

## Cursor UI setup

In **Cursor → Automations**, set **Model → Composer 2.5** on each job. Cross-check against [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents):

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
| Nightly E2E suite | [nightly-e2e-suite.md](./nightly-e2e-suite.md) | **Composer 2.5** |

## Rules

1. **Do not** change the automation model to work around a thin runbook — extend the runbook or trigger JSON ([automation-trigger-scope.md](./automation-trigger-scope.md)) instead.
2. **Split runs** (e.g. morning brief Slack-only, then a **separate** [sentry-incident-investigation.md](./sentry-incident-investigation.md) with `sentry_issue_url`) still saves scope; use **Composer 2.5** on both.
3. **MCP:** model choice does not replace bounded queries in [automation-session-start.md](./automation-session-start.md) (one issue, `--json` limits).
4. **Bugbot** on GitHub PRs is a separate Cursor product — not governed by this file.

When you add a new runbook, default its automation to **Composer 2.5** and add a row to the table above. Link this file from [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents).