# Maintainer Cursor settings (cost)

**Not injected into agent sessions** — apply in **Cursor Settings** on your machine.

## Interactive model

| Work | Setting |
| ---- | ------- |
| Most edits in this repo | **Default model: Fast** / Composer-class |
| Auth, playback, Prisma migrations, multi-module refactors | Step up one tier |
| Scheduled Cloud Agents | [automation-model-tier.md](../automations/automation-model-tier.md) (Digest / Ops / Fix) |

**New chat** per stack layer or after ~30 minutes of back-and-forth.

## User Rules (replace long global templates)

Project **AGENTS.md**, **sessionStart**, and **`.cursor/rules/`** already encode filtermydiscogs workflow and token budget. Keep **User Rules** short so they are not re-sent as thousands of tokens every turn.

Paste into **Cursor → Settings → Rules → User Rules** (adjust to taste):

```text
filtermydiscogs: follow repo AGENTS.md and handbook routing; token budget is automatic. Create commits or PRs only when I ask; use ./scripts/git-commit.sh for commits. Do not paste or load whole conventions.md or patterns.md.
```

Repo-specific commit/PR detail lives in [create-pr/SKILL.md](../skills/create-pr/SKILL.md) and your user rule’s git skill — do not duplicate full runbooks in User Rules.

## Plugins

If every chat includes duplicate **Vercel** “Knowledge Updates” blocks, disable or narrow the Vercel plugin for this workspace when you are not doing deploy work.

## Optional task prompts

Scope tightening only: [cheap-session.md](./cheap-session.md).