#!/usr/bin/env bash
# Vercel Ignored Build Step for apps/marketing.
# Exit 0 = skip build; exit 1 = build.
# Docs: https://vercel.com/docs/project-configuration/git-settings#ignored-build-step
#
# Runs with cwd = apps/marketing when Root Directory is set. Use :(top) so
# pathspecs are always repo-root-relative (plain paths are cwd-relative).
set -euo pipefail

# Always build the first commit on a branch / empty history.
if ! git rev-parse --verify HEAD^ >/dev/null 2>&1; then
  exit 1
fi

# Build when marketing or its workspace dependencies change.
if git diff --quiet HEAD^ HEAD -- \
  ':(top)apps/marketing' \
  ':(top)packages/core' \
  ':(top)packages/ui' \
  ':(top)packages/contracts' \
  ':(top)pnpm-lock.yaml' \
  ':(top)package.json' \
  ':(top)pnpm-workspace.yaml' \
  ':(top)scripts/vercel-ignore-marketing.sh'
then
  echo "No marketing-related changes; skipping build."
  exit 0
fi

echo "Marketing-related changes detected; building."
exit 1
