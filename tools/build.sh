#!/bin/bash
# Builds the two downloads: dist/OIM-SOCIAL-HUB-Mac.zip and dist/OIM-SOCIAL-HUB-Windows.zip.
# Each holds one folder, "OIM SOCIAL HUB", with the app plus only that computer's start/stop/update files.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist
APP=(server.js reset-password.js package.json README.md lib public docs)
for OS in Mac Windows; do
  STAGE="dist/stage-$OS/OIM SOCIAL HUB"; mkdir -p "$STAGE"
  cp -R "${APP[@]}" "$STAGE"/
  for f in "$OS"/*; do [ "$(basename "$f")" = README.md ] || cp "$f" "$STAGE"/; done
  rm -f "$STAGE/README.md"; cp README.md "$STAGE/README.md"
  cp "$OS/README.md" "$STAGE/START HERE.md"; rm -f "$STAGE/README.md.1"
  find "$STAGE" -name .DS_Store -delete
  [ "$OS" = Mac ] && chmod +x "$STAGE"/*.command
  (cd "dist/stage-$OS" && zip -qrX "../OIM-SOCIAL-HUB-$OS.zip" "OIM SOCIAL HUB")
  rm -rf "dist/stage-$OS"
done
ls -la dist
