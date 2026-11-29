#!/usr/bin/env sh
# Redeploy main to the VPS and follow the run until it finishes.
set -e
gh workflow run deploy.yml -R syahrularifuddin/vim-game --ref main
sleep 5
gh run watch -R syahrularifuddin/vim-game --exit-status "$(gh run list -R syahrularifuddin/vim-game -w Deploy -L 1 --json databaseId -q '.[0].databaseId')"
