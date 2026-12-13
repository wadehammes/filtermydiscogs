---

name: component-and-po-specs
description: >-
  Component Jest specs, page objects, TestProviders, api mocks. Use for
  src/components/**/*.spec.tsx and context specs.
---

# Component and PO specs

Handbook: [conventions.md → Testing](../../docs/handbook/conventions.md#testing), [Page object pattern](../../docs/handbook/conventions.md#page-object-pattern), [components.md → Testing](../../docs/handbook/components-testing.md#testing).

## Page objects (`*.po.tsx`)

- Extend [`BasePageObject`](../../src/tests/BasePageObject.po.tsx); **`testId = "fmd<ComponentName>"`** matches component root.
- **Mocks + render helpers only** — no `screen.getBy*`, no assertions, no `waitFor` in POs. All **`api.*`** wiring lives here (**`setupMocks()`**, **`mockApiResponse`**, **`mockPendingApiResponse`**, shared setup helpers)—never in **`.spec.tsx`** (non-negotiable **#6** in conventions).
- Defaults on JSX, then **`{...overrides}`** — no conditional spread per optional prop.
- Private **`*Element(overrides)`** shared by `render*` / `rerender*`.

## Specs

- Import PO first; assert with **`screen`** / **`userEvent`**. POs extending **`ReleaseOpenPrefetchPageObject`**: declare **`jest.mock("src/api/urls")`** in the leaf **`.po.tsx`** after imports (see conventions — import sort breaks base-PO-only mocks).
- Default **`render`** uses **`TestProviders`**. Query/auth/crate context specs use a minimal provider tree; lightweight bridge contexts mount the provider in the SUT and use default **`render`** (see conventions → **Custom render** + **Context specs**).
- Mock **`src/api/urls`** — not query hooks. Use [`setupDefaultCrateApiMocks`](../../src/tests/mocks/setupDefaultCrateApiMocks.ts) when `CrateProvider` mounts.
- MSW: endpoint/client specs only ([`.jest/setupMswForApiSpecs.ts`](../../.jest/setupMswForApiSpecs.ts)); feature UI still mocks **`api.*`**.

## Hook specs

Use skill **`hook-feature-specs`** — not this file.
