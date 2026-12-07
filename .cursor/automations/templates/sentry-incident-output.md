# Sentry incident — output templates

**Runbook:** [sentry-incident-investigation.md](../sentry-incident-investigation.md)

Hand off in two places: the **GitHub PR** (when you open one) and the **automation run’s final message** (always). We do not use Slack.

## If fixed — open a PR and finish the run summary

Put the technical detail in the PR body (`gh pr edit` per **create-pr** skill). End the automation run with a short summary that includes:

- Error signature(s) addressed
- Root cause (one line)
- Fix summary and validation
- Any remaining risk
- Link to the Sentry issue
- Link to the GitHub PR

```markdown
## Sentry fix — filtermydiscogs

**Issue(s):** FMD-NEXTJS-… — <title>
**Sentry:** <issue URL>
**Impact:** production | users: N | user.visible: true/false | api.route: …

**Root cause:** <one paragraph>

**Fix:** <bullets + key files>

**Validation:**

- [ ] pnpm lint:all
- [ ] pnpm test:changed / named specs
- [ ] handbook:check if src/ changed

**PR:** <GitHub PR URL>
**Remaining risk:** <none or explicit>

**Post-merge:** confirm Sentry auto-resolve via `Fixes FMD-NEXTJS-…`
```

## If not fixable with high confidence — run summary only

Do not open a PR. Post the full investigation as the automation run’s final message:

```markdown
## Sentry investigation — no PR

**Issue(s):** …
**Sentry:** <issue URL>
**Severity assessment:** (fatal? user-visible? frequency?)

**What we know:** stack, tags, replay notes

**Hypotheses ruled in/out:**

**Recommended follow-up:** <concrete steps>

**Do not:** <any tempting wrong fixes>
```

## Sentry-only (noise / accepted)

Use **`update_issue`** to ignore with a **written reason** referencing the handbook section; **no PR**. Summarize what you ignored and why in the run’s final message.