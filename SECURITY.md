# Security Policy

## Supported versions

[Filter My Discogs](https://filtermydisco.gs) is deployed from **`main`**, which tracks the latest **`v*`** release tag. Security fixes land on **`staging`** first, then ship in the next tagged release.

| Version / ref                    | Supported with security updates    |
| -------------------------------- | ---------------------------------- |
| Latest **`v*`** tag (production) | Yes                                |
| **`staging`** (trunk / previews) | Yes                                |
| Older **`v*`** tags              | No — upgrade to the latest release |

Release process: [docs/handbook/platform.md → Releases](./docs/handbook/platform.md#releases).

## Reporting a vulnerability

**Please do not open a public GitHub issue** for security bugs that could affect users before a fix is available.

### Preferred: GitHub private reporting

Use **[GitHub private vulnerability reporting](https://github.com/wadehammes/filtermydiscogs/security/advisories/new)** for this repository when the form is enabled. That keeps details confidential until we publish an advisory.

### Email

You can also email **[noise@filtermydisco.gs](mailto:noise@filtermydisco.gs)** (same address as [About → Contact](https://filtermydisco.gs/about)). Include:

- A clear description of the issue and impact
- Steps to reproduce (URLs, requests, or screenshots if relevant)
- Whether you believe it affects production, previews, or local dev only

### What to expect

- **Acknowledgement:** within a few business days when we can triage
- **Updates:** periodic status while we investigate; we may ask for clarification
- **Fix:** security patches merge to **`staging`**, then go out with the next **`v*`** release to production
- **Credit:** we are happy to acknowledge reporters in the GitHub advisory or release notes when you want that

General product bugs and feature ideas are fine as [public issues](https://github.com/wadehammes/filtermydiscogs/issues) or [Discussions](https://github.com/wadehammes/filtermydiscogs/discussions); reserve this channel for exploitable or sensitive security concerns.

## Dependency and supply-chain hygiene

Maintainers monitor **Dependabot** and **`pnpm audit`** on **`staging`**. Transitive dependency pins live in [`pnpm-workspace.yaml`](./pnpm-workspace.yaml) **`overrides`** (see [platform.md](./docs/handbook/platform.md)).
