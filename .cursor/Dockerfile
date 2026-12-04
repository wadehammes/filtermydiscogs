# Cloud Agent base image (code is cloned later; do not COPY the repo).
# Aligns with .tool-versions (Node 26, pnpm 12) and gh-stack for `st`.

FROM node:26-bookworm

ARG PNPM_VERSION=12.26.0
RUN corepack enable && corepack prepare "pnpm@${PNPM_VERSION}" --activate

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl git \
  && install -m 0755 -d /etc/apt/keyrings \
  && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
    -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
  && chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
  && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
    > /etc/apt/sources.list.d/github-cli.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends gh \
  && rm -rf /var/lib/apt/lists/*

USER node
WORKDIR /home/node

RUN gh extension install github/gh-stack \
  && curl -fsSL https://gist.githubusercontent.com/wadehammes/1bcc3aad88f876e3ac68e642df2899b5/raw/gh-stack.zsh \
    -o /home/node/.gh-stack.zsh \
  && printf '%s\n' '. "$HOME/.gh-stack.zsh" 2>/dev/null || true' >> /home/node/.bashrc