#!/bin/bash
set -e

cd "$(dirname "$0")"

echo ">> Fetching remote..."
git fetch origin

echo ">> Resetting to remote main..."
git reset --soft origin/main

echo ">> Creating branch triage-web-content-updates..."
git checkout -b triage-web-content-updates

echo ">> Staging triage-web + locale changes..."
git add packages/triage-web/ specs/content/i18n/locales/pt/concierge.json

echo ">> Committing..."
git commit -m "fix: remove duplicate Lisbon T1 step, normalize Shopper portal text"

echo ">> Pushing to origin..."
git push -u origin triage-web-content-updates

echo ">> Done! Branch pushed to https://github.com/leticiabfrancisco/SP-triage-app-updates/tree/triage-web-content-updates"
