# Cloud Agent base image (code is cloned later; do not COPY the repo).
# Aligns with .tool-versions (Node 26, pnpm 12) and gh-stack for `st`.
# Node 26 images no longer ship corepack, so pnpm is installed with npm.

FROM node:26.15.1-bookworm

ARG PNPM_VERSION=12.30.1
RUN npm install -g "pnpm@${PNPM_VERSION}"

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl git jq zsh tmux sudo \
    postgresql postgresql-contrib \
    libasound2 libatk-bridge2.0-0 libatk1.0-0 libcups2 libdrm2 libgbm1 \
    libnspr4 libnss3 libxcomposite1 libxdamage1 libxfixes3 libxkbcommon0 \
    libxrandr2 \
  && install -m 0755 -d /etc/apt/keyrings \
  && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
    -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
  && chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
  && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
    > /etc/apt/sources.list.d/github-cli.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends gh \
  && echo 'node ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/node \
  && chmod 0440 /etc/sudoers.d/node \
  && rm -rf /var/lib/apt/lists/*

USER node
WORKDIR /home/node

ENV PATH="/home/node/bin:/usr/local/bin:${PATH}"

RUN gh extension install github/gh-stack \
  && curl -fsSL https://gist.githubusercontent.com/wadehammes/1bcc3aad88f876e3ac68e642df2899b5/raw/gh-stack.zsh \
    -o /home/node/.gh-stack.zsh \
  && mkdir -p /home/node/bin \
  && printf '%s\n' \
    '#!/usr/bin/env bash' \
    'exec zsh -ic '"'"'source "$HOME/.gh-stack.zsh" 2>/dev/null; st "$@"'"'"' bash "$0" "$@"' \
    > /home/node/bin/st \
  && chmod 755 /home/node/bin/st \
  && printf '%s\n' '. "$HOME/.gh-stack.zsh" 2>/dev/null || true' >> /home/node/.bashrc

USER root
RUN ln -sf /home/node/bin/st /usr/local/bin/st
USER node
