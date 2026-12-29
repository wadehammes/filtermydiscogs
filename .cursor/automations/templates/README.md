# Automation output templates

Long **Slack**, **run summary**, and **PR body** examples live here so main runbooks stay workflow-focused. Automations should **not** read these files until the runbook **Run path** says to compose output ([automation-session-start.md](../automation-session-start.md) → Deliverables).

**All Slack posts:** [automation-slack-readability.md](../automation-slack-readability.md) — section order, mobile line length, dividers, checklist (compose time, with locale).

| File | Runbook |
| ---- | ------- |
| [morning-production-health-brief-slack.md](./morning-production-health-brief-slack.md) | [morning-production-health-brief.md](../morning-production-health-brief.md) |
| [sentry-incident-output.md](./sentry-incident-output.md) | [sentry-incident-investigation.md](../sentry-incident-investigation.md) |
| [test-coverage-output.md](./test-coverage-output.md) | [test-coverage.md](../test-coverage.md) |
| [deep-bug-scan-output.md](./deep-bug-scan-output.md) | [deep-bug-scan.md](../deep-bug-scan.md) |
| [nightly-e2e-suite-output.md](./nightly-e2e-suite-output.md) | [nightly-e2e-suite.md](../nightly-e2e-suite.md) |

Smaller runbooks may keep inline templates until they exceed ~80 lines of example text.