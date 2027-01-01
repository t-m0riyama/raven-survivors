#!/usr/bin/env bash
# Print code=false if only *.md files changed since commit $1, otherwise code=true.
# When in doubt (no usable base: manual run, new branch, force push), check everything.
set -euo pipefail
base=${1:-}
if [ -z "$base" ] || ! git rev-parse --verify --quiet "$base^{commit}" >/dev/null; then
  echo code=true
  exit
fi
# --no-renames lists both names, so turning a script into a document still counts.
files=$(git -c core.quotePath=false diff --name-only --no-renames "$base" HEAD)
if [ -n "$files" ] && ! grep -qv '\.md$' <<<"$files"; then
  echo code=false
else
  echo code=true
fi
