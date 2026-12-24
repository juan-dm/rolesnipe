#!/usr/bin/env bash
# Gets a new T3 Code worktree (a separate copy of the repo for one task) ready to use.
# Git leaves ignored files behind, so this copies the ones the agents need from the
# main checkout, then installs the packages. T3 Code runs it by itself after its
# Setup action has been imported from t3.json (docs/agent-workflow.md).
# It never prints what is inside a file. Safe to run again.
set -euo pipefail

here="${T3CODE_WORKTREE_PATH:-$(git rev-parse --show-toplevel)}"
main="${T3CODE_PROJECT_ROOT:-$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")}"
cd "$here"

if [ "$(cd "$main" && pwd -P)" != "$(pwd -P)" ]; then
  for item in .env.local CLAUDE.local.md .claude/settings.local.json private/build-plan.md supabase/.temp evals/data/listings.jsonl $(cd "$main" && ls evals/data/answers-*.jsonl 2>/dev/null || true); do
    if [ ! -e "$main/$item" ]; then
      echo "Not in the main checkout, skipped: $item"
    elif [ -e "$item" ]; then
      echo "Already here, kept: $item"
    elif ! git check-ignore -q "$item"; then
      echo "Not ignored by Git, so not copied: $item" >&2
      exit 1
    else
      mkdir -p "$(dirname "$item")"
      cp -Rp "$main/$item" "$item"
      echo "Copied: $item"
    fi
  done
fi

# The project runs on the Node version in .nvmrc.
want="$(cat .nvmrc)"
if [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)" != "$want" ] && [ -s "$HOME/.nvm/nvm.sh" ]; then
  set +u
  . "$HOME/.nvm/nvm.sh"
  nvm use "$want" >/dev/null
  set -u
fi
echo "Node $(node -v)"

npm ci --prefer-offline --no-audit --no-fund
npx next typegen
echo "Ready."
