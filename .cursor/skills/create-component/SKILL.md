---

name: create-component
description: Build a new component or page section after checking whether an existing one already covers it. Reuses or extends what's there when it can, scaffolds with pnpm scaffold, writes PO and spec, and runs read-only reviewers before finishing. Use for new UI under src/components, new sections, or "do we already have this?" layout questions.
---

# Create a component

Existing components decide whether anything needs building. The handbook decides how it's built. Reviewers check styling before you finish.

## Read these first

- `docs/handbook/components.md`: scaffold, folder layout, shared modules, `data-testid`
- `docs/handbook/conventions.md`: TypeScript, React/JSX, **CSS and styling**
- `docs/handbook/conventions.md` → Page object pattern + hook spec checklist when tests change
- `src/constants/userFacingCopy.registry.ts` when the UI shows governed marketing or product copy
- [scaffold-components](../scaffold-components/SKILL.md), [component-and-po-specs](../component-and-po-specs/SKILL.md)
- [overlays-and-base-ui](../overlays-and-base-ui/SKILL.md) when the UI is a dialog, menu, select, or portaled surface
- [nextjs-agent-skills](../nextjs-agent-skills/SKILL.md) when wiring into **`src/app`** or verifying a page in **`pnpm dev`** (→ **`vercel/next.js@next-dev-loop`**)

## 1. Check what exists

Answer this before writing code.

- `src/components/`: one folder per component — read the two or three closest to the request.
- Shared modules under `src/styles/modules/` and handbook-named building blocks (`FormDialog`, `IconButton`, `InlinePopoverMenu`, …).

Compare layout first (grid of cards, media + text, list, toolbar), then props, client behavior, and purpose. Ignore literal copy strings.

| Decision   | When                                                          | Next                                      |
| ---------- | ------------------------------------------------------------- | ----------------------------------------- |
| **Reuse**  | An existing component covers the layout with props            | Stop — name component + props             |
| **Extend** | One component covers most of it with an optional prop/variant | Edit that folder; keep defaults unchanged |
| **New**    | Nothing fits without muddying an existing component           | Steps 2–5                                 |

When two choices both fit, ask the engineer.

## 2. Build it

1. Run **`pnpm scaffold <Name>`** (PascalCase). Hooks block hand-authored folders.
2. Component: arrow function, `src/…` imports, root **`data-testid="fmd<Name>"`**, **`classNames`** for module classes.
3. Style in `<Name>.module.css` per handbook CSS (mobile-first, tokens, shared modules where documented).
4. User-visible strings: constants or copy registries per [data-storage.md](../../docs/handbook/data-storage.md) / `userFacingCopy.registry.ts` — not ad hoc marketing claims.

## 3. Test it

- PO (`.po.tsx`) owns API mocks; `.spec.tsx` uses the PO only ([component-and-po-specs](../component-and-po-specs/SKILL.md)).
- Factories in `src/tests/factories/` for domain-shaped props.
- **`pnpm test:file <spec-path>`** on the new spec.

## 4. Review it

Run **`styling-reviewer`** and **`testing-reviewer`** (`.cursor/agents/`) on changed CSS, specs, and POs. Fix findings, then **`pnpm lint:all`**. If the component mounts from **`src/app`** or a layout segment, run **`next-dev-loop`** against the affected route with **`pnpm dev`** up. Update handbook in the same PR when you introduce a pattern worth documenting.

## 5. Report

- Reuse / extend / new decision and why
- Files touched
- Reviewer verdict and fixes
- Anything left for the engineer (e.g. Playwright, handbook gap)
