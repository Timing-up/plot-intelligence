#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEB_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$WEB_DIR"

echo "[deploy] 1/4 Syncing real research metrics from workspace..."
python3 scripts/sync_research_data.py

echo "[deploy] 2/4 Running privacy & secret leak check..."
if grep -qE "(/Users/|sk-[A-Za-z0-9]{16,}|API_KEY)" src/data/researchData.json; then
  echo "[deploy] ERROR: Detected potential local path or secret string in researchData.json. Aborting!" >&2
  exit 1
fi

echo "[deploy] 3/4 Building production bundle..."
npm run build

REMOTE_URL="$(git remote get-url origin)"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

cp -R dist/. "$TMP_DIR/"
touch "$TMP_DIR/.nojekyll"

echo "[deploy] 4/4 Publishing static bundle to gh-pages branch..."
(
  cd "$TMP_DIR"
  git init -q -b gh-pages
  git config user.name "$(git -C "$WEB_DIR" config user.name || echo 'Timing-up')"
  git config user.email "$(git -C "$WEB_DIR" config user.email || echo 'Timing-up@users.noreply.github.com')"
  git add -A
  git commit -q -m "Deploy Plot Intelligence Atlas ($(date -u '+%Y-%m-%d %H:%M UTC'))"
  git remote add origin "$REMOTE_URL"
  git push -f origin gh-pages
)

echo "[deploy] Done! Site will be live shortly at https://timing-up.github.io/plot-intelligence/"
