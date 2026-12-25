#!/usr/bin/env bash
set -euo pipefail
# Wait only for the requested artifact, independent of the other platform.
for _ in $(seq 1 90); do
  if gh api "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN/artifacts" --jq '.artifacts[].name' | grep -Fx "$ARTIFACT"; then exit 0; fi
  status=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN" --jq '.status')
  if [ "$status" = completed ]; then echo "Source run finished without $ARTIFACT"; exit 1; fi
  sleep 10
done
echo "Timed out waiting for $ARTIFACT"; exit 1
