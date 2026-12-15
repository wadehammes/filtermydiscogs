SHELL := /bin/bash
.SILENT: release verify-vercel-team

release: verify-vercel-team
	@set -e; \
	if [ "$$(git branch --show-current)" != "staging" ]; then echo "release can only be run from staging branch."; exit 1; fi; \
	release_tag="$(tag)"; \
	if [ -z "$$release_tag" ]; then \
		release_tag="$$(bash "$(CURDIR)/scripts/suggest-release-tag.sh")"; \
		echo "Using tag $$release_tag"; \
	fi; \
	bash "$(CURDIR)/scripts/validate-release-tag.sh" "$$release_tag"; \
	git tag "$$release_tag"; \
	git push origin "$$release_tag" && \
	bash "$(CURDIR)/scripts/watch-release.sh" "$$release_tag"

verify-vercel-team:
	command -v curl >/dev/null || { echo "curl is required."; exit 1; }
	command -v node >/dev/null || { echo "node is required."; exit 1; }
	bash "$(CURDIR)/scripts/verify-vercel-for-release.sh"
