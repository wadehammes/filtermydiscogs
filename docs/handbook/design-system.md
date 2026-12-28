# Design system (`src/ui`)

Shared UI primitives and CSS boundaries. Voice: **[BRAND.md](../../BRAND.md)**. Token + catalog map: **[design-tokens.md](../../design-tokens.md)**. APIs: [components.md](components.md), [components-catalog.md](components-catalog.md).

## Map

| Area | Path |
| ---- | ---- |
| Primitives | [`src/ui/<Name>/`](../../src/ui/) — component + colocated CSS |
| Features | [`src/components/`](../../src/components/) — domain layout and wiring only |
| Shared modules | [`src/styles/modules/`](../../src/styles/modules/) — typography, dashboard-card, drawers (TSX import) |
| Tokens | [`src/styles/themes/`](../../src/styles/themes/) |

## No feature `composes` from `src/ui`

Turbopack does not merge `composes` from primitive modules onto feature exports. Feature CSS must not `composes` **`src/ui/**/*.module.css`**.

Use a primitive component, or import a **`*Classes` helper** / shared module in **TSX** (`classNames` merge). Same rule for [`focus-ring.module.css`](../../src/ui/FocusRing/focus-ring.module.css), [`text-action.module.css`](../../src/styles/modules/text-action.module.css), [`filter-control.module.css`](../../src/ui/FilterControl/filter-control.module.css).

**Exceptions:** [`field-label.module.css`](../../src/styles/modules/field-label.module.css) (`.label`); [`dashboard-card.module.css`](../../src/styles/modules/dashboard-card.module.css) (`.card` re-exports Card **`elevated`**).

Details: [conventions.md → CSS and styling](conventions.md#css-and-styling).

## `cardClasses` and `*Classes` helpers

[`cardClasses()`](../../src/ui/Card/cardClasses.ts) applies Card chrome on custom roots (`<Link>`, rows):

```tsx
className={cardClasses("elevated", styles.local)}
```

| Variant | Use |
| ------- | --- |
| `elevated` | Bordered panels (`theme-surface-elevated`) |
| `interactive` | Clickable hub tiles (shadow + hover lift) |

Also: `badgeClasses`, `noticeClasses`, `iconButtonClasses` — colocated `*Classes.ts` next to the primitive when variants apply off-primitive roots.

**Not for** [`ReleaseCard`](../../src/components/ReleaseCard/ReleaseCard.component.tsx) grid shells (inset `--release-card-stroke`). Dashboard may keep `composes: card` via `dashboard-card`. See [components.md → Cards](components.md#cards).

## Gap and spacing

Stack siblings with flex/grid **`gap: var(--space-*)`** ([`dashboard-stack.module.css`](../../src/styles/modules/dashboard-stack.module.css), [`StatsGrid`](../../src/ui/StatsGrid/StatsGrid.module.css)). Avoid `margin-top` between siblings. Optical padding → semantic tokens on the primitive (`--badge-padding`, …). Filter tap-target contract: **`filterControlStyles`** in TSX ([`filter-control.module.css`](../../src/ui/FilterControl/filter-control.module.css)).

## Extract when

Second feature needs identical chrome → new folder under **`src/ui/`** + spec/PO + [components-catalog.md](components-catalog.md) line. Prefer new **`variant`** on an existing primitive before copying CSS.

## See also

[components-testing.md](components-testing.md) · [patterns.md](patterns.md) (dashboard card chrome)