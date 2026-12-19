# Contact form Slack triage — thread reply templates

**Runbook:** [contact-form-slack-triage.md](../contact-form-slack-triage.md)

Load only when composing the **thread reply** ([automation-session-start.md](../automation-session-start.md) → Deliverables). Apply [automation-slack-readability.md](../automation-slack-readability.md) — keep replies **short** (phone-friendly). Use **`slack_send_message`** with **`thread_ts`**.

Always end with: `_fmd:contact_triage · automated_`

## Shared header

```
*FilterMyDiscogs — contact triage*
_{Category}_ · _{reporter name or “Anonymous”}_ · {ET time}
```

## fix — PR opened

```markdown
*FilterMyDiscogs — contact triage*
_{Category}_ · _{name}_ · {time} ET

*TL;DR*
🔧 *Fix* — PR opened for a clear app defect from this message.

*Read*
{one sentence — what was wrong}

*PR*
• <pr-url|#{number}>

*Validation*
lint:all · test:changed{ · test:e2e if run}

_fmd:contact_triage · automated_
```

## needs maintainer

Ping **@wadehammes** (or workspace user from [maintainer-locale.md](../maintainer-locale.md)).

```markdown
*FilterMyDiscogs — contact triage*
_{Category}_ · _{name}_ · {time} ET

*TL;DR*
🟡 *Needs you* — not PR-safe without your input.

*Why*
• {bullet — vague repro | account/data | feature scope | policy}

*Questions* _(reply in thread or email reporter)_
• {specific question 1}
• {optional question 2}

*If bug*
User should use in-app bug report when possible — still ok to investigate from here if they only used contact form.

@wadehammes

_fmd:contact_triage · automated_
```

## non_issue

```markdown
*FilterMyDiscogs — contact triage*
_{Category}_ · _{name}_ · {time} ET

*TL;DR*
🟢 *No action* — {thanks | FAQ | duplicate | general}.

*Note*
{one line — optional FAQ link or “replied by email if needed” reminder}

_fmd:contact_triage · automated_
```

## fix deferred (dedup)

When MEMORIES or open PR already covers the same defect:

```markdown
*FilterMyDiscogs — contact triage*
_{Category}_ · _{name}_ · {time} ET

*TL;DR*
🟡 *Fix in flight* — deferred; open PR already tracks this.

*PR*
• <url|#{number}>

_fmd:contact_triage · automated_
```