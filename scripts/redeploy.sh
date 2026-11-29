#!/usr/bin/env sh
# Redeploy main to the VPS and follow the run until it finishes.
set -e
R=syahrularifuddin/vim-game
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh workflow run deploy.yml -R "$R" --ref main
# Find the run this dispatch created (newest workflow_dispatch run started after `since`).
for _ in $(seq 60); do
  id=$(gh run list -R "$R" -w Deploy -e workflow_dispatch -L 5 --json databaseId,createdAt \
    -q "[.[] | select(.createdAt >= \"$since\")] | first | .databaseId // empty")
  [ -n "$id" ] && exec gh run watch -R "$R" --exit-status "$id"
  sleep 5
done
echo "Dispatched; the run is still queued. Follow it at https://github.com/$R/actions/workflows/deploy.yml"
