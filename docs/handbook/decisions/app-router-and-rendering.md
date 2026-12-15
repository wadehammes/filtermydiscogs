# App Router and rendering

Vercel global skills (**next-dev-loop**, **vercel-react-best-practices**, …): route via [nextjs-agent-skills/SKILL.md](../../.cursor/skills/nextjs-agent-skills/SKILL.md). **This file and [conventions.md](../conventions.md) win** over generic skill advice.

## Routes and shells

| If you need… | Use | Not |
| ------------ | --- | --- |
| Route metadata, static shells | Thin server **`page.tsx`** | Business logic in server page |
| Interactive collection/crate/playback UI | **`*Client.tsx`** **static-imported** from `page.tsx` | **`next/dynamic`** on those `*Client` imports (Turbopack dev breakage) |
| Heavy in-tree UI (queue drawer, mosaic wrapper) | [`createClientLazyComponent`](../../src/utils/createClientLazyComponent.ts) entry wrapper | Dynamic import on the page shell |
| Loading UI during navigation | Segment **`loading.tsx`** + shared loaders | Client-only spinners that fight PPR |
| Pathname only on click (e.g. support toast) | **`window.location.pathname`** in the handler | **`usePathname`** at render when avoidable |
| Auth/playback gate during client transition | **`PathnameContext`** + [`useAuthenticatedGatePathname`](../../src/hooks/useAuthenticatedGatePathname.hook.ts) | Dev **`usePathname`** at render on gate |
| New component folder | **`pnpm scaffold <Name>`** | Hand-authored folder trees |

Details: [architecture.md](../architecture.md), [components.md](../components.md), [platform.md → PPR](../platform.md).

## SSR, portals, and client-only UI

| If you need… | Use | Not |
| ------------ | --- | --- |
| `document` / `window` / body portal | **[`BrowserOnly`](../../src/components/BrowserOnly/BrowserOnly.component.tsx)** + child that portals | **`createPortal(..., document.body)`** as inline **`BrowserOnly` children** (runs during prerender) |
| Global playback dock / bottom drawer body portal | Dedicated portal child (e.g. **`PlaybackDockPortal`**, **`BottomDrawerBodyPortal`**) inside **`BrowserOnly`** | Portal at JSX eval time above the gate |
| Modal scroll lock on mobile | **`usePlaybackPageScrollLock`** on shell scroll root | Base UI dialog locking `document` alone |
| Marketing images / login preview | **`BrowserOnly`** or deferred mount (**`scheduleIdleWork`**) | Assume client APIs in server render |

Details: [components-catalog.md](../components-catalog.md), [patterns.md → Protected routes](../patterns.md#protected-routes).