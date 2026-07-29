#!/usr/bin/env bash
# Vercel Ignored Build Step for apps/marketing.
# Exit 0 = skip build; exit 1 = build.
# Docs: https://vercel.com/docs/project-configuration/git-settings#ignored-build-step
set -euo pipefail

# Always build the first commit on a branch / empty history.
if ! git rev-parse --verify HEAD^ >/dev/null 2>&1; then
  exit 1
fi

# Build when marketing or its workspace dependencies change.
if git diff --quiet HEAD^ HEAD -- \
  apps/marketing \
  packages/core \
  packages/ui \
  packages/contracts \
  pnpm-lock.yaml \
  package.json \
  pnpm-workspace.yaml \
  scripts/vercel-ignore-marketing.sh
then
  echo "No marketing-related changes; skipping build."
  exit 0
fi

echo "Marketing-related changes detected; building."
exit 1
