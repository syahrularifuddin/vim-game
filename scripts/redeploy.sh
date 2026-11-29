#!/usr/bin/env sh
# Redeploy main to the VPS and follow the run until it finishes.
set -e
R=syahrularifuddin/vim-game
last() { gh run list -R "$R" -w Deploy -e workflow_dispatch -L 1 --json databaseId -q '.[0].databaseId // 0'; }
before=$(last)
gh workflow run deploy.yml -R "$R" --ref main
for _ in $(seq 30); do
  id=$(last)
  [ "$id" -gt "$before" ] && exec gh run watch -R "$R" --exit-status "$id"
  sleep 2
done
echo "Dispatched, but the run did not appear within 60s. Check: gh run list -R $R -w Deploy" >&2
exit 1
