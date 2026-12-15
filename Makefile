SHELL := /bin/bash
.SILENT: release verify-vercel-team

release:
	RELEASE_TAG="$(tag)" pnpm run make:release

verify-vercel-team:
	bash "$(CURDIR)/scripts/release-local.sh" verify-vercel-team
