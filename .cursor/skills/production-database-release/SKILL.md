---
name: production-database-release
description: >-
  Prisma 8 production/preview database releases — migration plan, read-only preflight,
  Vercel build migrate, migrate-only policy, and never manual prod db update.
  Use when the user asks to release contract/migrations to production, run preflight,
  db:pull:prod, ship schema changes, recover from SIGNATURE_MISMATCH, or wants the
  agent to walk through production DDL safely. Slash: /production-database-release.
---

# Production database release

**Handbook (canonical detail):** [database.md → Production database release runbook](../../docs/handbook/database.md#production-database-release-runbook).

**Related:** [platform.md → Releases](../../docs/handbook/platform.md#releases) · [prisma-and-migrations](../prisma-and-migrations/SKILL.md) (day-to-day contract edits).

## When to use

- User mentions **production database**, **release preflight**, **contract migration**, **`db:pull:prod`**, **Prisma 8 migrate**, or **never manual prod DDL** again.
- Before **`pnpm release`** / **`v*`** tag when the diff touches **`src/prisma/contract.prisma`**, **`migrations/`**, or **`package.json`** Prisma pins.
- After an incident (**`column does not exist`**, **`CONTRACT.SIGNATURE_MISMATCH`**, spike between DDL and deploy).

## Non-negotiables (say these explicitly if the user asks to “just reconcile prod”)

1. **Never run `prisma db update` / `pnpm db:push` against production** — use committed migrations + Vercel **`pnpm build`** only.
2. **Never run local `pnpm db:migrate:deploy` / `db sign` with `FMD_DATABASE_TARGET=production`** — guard blocks; Prisma policy refuses reconcile after first locked deploy.
3. **Preflight and `db:pull:prod` are read-only on production** except what **`db:release-preflight`** runs (**`db migrate --show`**, verify, status).
4. If production DB is wrong, fix with **`migration plan`** + merge + deploy — not one-off reconcile scripts.

## Agent workflow (run in order)

Copy this checklist into your reply and tick as you go:

```
- [ ] 1. Confirm scope: contract/migration release vs app-only vs incident
- [ ] 2. Read handbook runbook section (link above) if not loaded this session
- [ ] 3. st view --json; work on staging stack / release branch as needed
- [ ] 4. Authoring path OR release path OR incident path (below)
- [ ] 5. Report: commands run, preflight result, next human step (tag/deploy)
```

### Path A — Author new migration (not on production yet)

1. **`pnpm contract:emit`** after contract edits.
2. **`pnpm migration:check`** (no DB).
3. On preview: user or agent with Vercel access — **`pnpm db:pull:staging`**, alignment, **`pnpm migration:plan`**, commit **`migrations/`** + update refs:

   ```bash
   pnpm exec prisma migration ref set preview <migration-dir>
   pnpm exec prisma migration ref set production <migration-dir>
   ```

4. Merge to **`staging`**; confirm **Preview** Vercel build logs show **`migrate-deploy`** + **`db-verify-build: OK`**.
5. Proceed to **Path B** before production tag.

### Path B — Release to production (read-only gates, then tag)

Run from repo root on **`staging`** with clean tree for release:

```bash
pnpm db:release-preflight:production
```

If green:

```bash
pnpm release    # or user-approved tag / release-tag workflow
```

Tell the user: **production DDL happens in the Production Vercel build** (`migrate-deploy.sh` → `db migrate --to production`), not in this shell.

If red (**`db migrate --show`** / migration check / status — not advisory **`db verify`**):

- Capture **`migration status --to production`**, **`db migrate --show --to production --permit-policy-change`**, and any **`db verify`** warning output.
- Propose **migration plan** + PR — **do not** suggest prod **`db update`**, **`db sign`**, or removed reconcile scripts.

### Path C — Incident (app errors after schema drift)

1. Confirm deployed commit vs DB state (Sentry SQL errors, build version).
2. If **DB was changed before app deploy**: priority is **production deploy** of code on **`staging`/`main`** that matches contract — no further manual DDL.
3. If **build fails verify/migrate**: inspect logs; fix **git** migrations; redeploy.
4. Escalate **`SIGNATURE_NOT_IN_GRAPH`** per handbook — plan migrations, never prod reconcile.

## Commands reference

| Goal | Command |
|------|---------|
| Validate migration files | `pnpm migration:check` |
| Preview env (mutable) | `pnpm db:pull:staging` → `db:push` / `db:migrate:deploy` |
| Prod env (read-only) | `pnpm db:pull:prod` → `pnpm db:verify` only |
| Before tag | `pnpm db:release-preflight:production` |
| Ship tag | `pnpm release` |
| Apply prod DDL | **None locally** — Vercel Production **`pnpm build`** |

## What to run vs what to tell the user

| Agent can run | User / Vercel only |
|---------------|-------------------|
| `migration:check`, `contract:emit`, tests, lint | `pnpm release` (if user wants tag) |
| `db:release-preflight:*` (needs `vercel` CLI auth) | Promote Vercel production / watch build |
| Edit migrations + refs in PR | `db:pull:prod` when they need verify (stamps guard) |

Always state: **“I will not run mutating Prisma against production from this session.”**

## Output template

```markdown
## Production database release

**Mode:** [authoring | preflight | incident]

**Contract hash:** `<storageHash from contract.json>`

**Commands run:**
- …

**Preflight / build:** [OK | FAILED — summary]

**Next steps:**
1. …

**Explicit:** Production DDL only via Vercel `pnpm build` after merge/tag — no manual prod `db update`.
```