---

name: prisma-and-migrations
description: >-
  Prisma schema changes, migrate, db:generate, crate models. Use when editing
  prisma/ or crate API behavior.
---

# Prisma and migrations

Handbook: [database.md](../../docs/handbook/database.md). **Production releases:** [production-database-release](../production-database-release/SKILL.md) (do not improvise prod DDL).

## After `schema.prisma` changes

```bash
pnpm db:generate    # always — client must match schema
pnpm db:migrate     # local dev migration
```

Session stop hook nudges **`db:generate`** when schema changed. CI/build run generate via **`postinstall`** / **`predev`**.

## Commands

| Task                 | Command                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------- |
| Local migrate        | `pnpm db:migrate`                                                                             |
| Prototype push (preview/local) | `pnpm db:push` — **never** after `pnpm db:pull:prod` (guard blocks)                  |
| Staging DB env       | `pnpm db:pull:staging` then `pnpm db:migrate:staging` / `db:push`                             |
| Production DDL       | **Vercel `pnpm build` only** — `migrate-deploy.sh` → `db migrate --to production`              |
| Studio               | `pnpm db:studio`                                                                              |
| Migrations vs schema | `pnpm db:diff:migrations` (requires **`SHADOW_DATABASE_URL`** or localhost **`{db}_shadow`**) |

Generated client is **not committed** — run generate after pull.

## API work

- Crate routes: scope by **verified OAuth user id** — see skill **`api-routes`**.
- Schema reference: [database.md → Models](../../docs/handbook/database.md#models), [API routes table](../../docs/handbook/database.md#api-routes).

## Deploy

Vercel runs **`prisma migration check`**, **`db migrate --to production|preview`**, and **`db verify`** before `next build` ([database.md → releases](../../docs/handbook/database.md#production--preview-database-releases)). Preview and Production are **separate** Postgres instances.
