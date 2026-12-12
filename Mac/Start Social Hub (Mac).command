#!/bin/bash
cd "$(dirname "$0")"; [ -f server.js ] || cd ..  # works from the downloaded zip and from the GitHub "Code" download
# Clear the "downloaded from the internet" flag on the Hub's own files, so macOS only asks once.
xattr -dr com.apple.quarantine . 2>/dev/null
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Download the LTS version from https://nodejs.org then run this again."
  read -n 1 -s -r -p "Press any key to close"
  exit 1
fi
if curl -s -o /dev/null --max-time 1 http://localhost:5757/healthz; then
  echo "OIM SOCIAL HUB is already running — opening it."
  open http://localhost:5757
  exit 0
fi
# First run from a download (Desktop, Downloads, Documents, or the GitHub "Code" zip)? Install it properly:
# copy the Hub into your home folder as "OIM SOCIAL HUB", set it to run in the background, and open it.
HERE="$(pwd)"; DEST="$HOME/OIM SOCIAL HUB"
case "$HERE" in "$HOME/Desktop"*|"$HOME/Downloads"*|"$HOME/Documents"*|*/Mobile\ Documents/*) NEEDS_INSTALL=1;; esac
[ -d "$HERE/Mac" ] && [ "$HERE" != "$DEST" ] && NEEDS_INSTALL=1
if [ -n "$NEEDS_INSTALL" ]; then
  echo "  Setting up OIM SOCIAL HUB in your home folder ($DEST)…"
  mkdir -p "$DEST"
  rsync -a --exclude data --exclude hub.log --exclude .git --exclude .github --exclude tests --exclude tools --exclude Windows --exclude Mac "$HERE"/ "$DEST"/
  if [ -d "$HERE/Mac" ]; then cp "$HERE"/Mac/*.command "$DEST"/; cp "$HERE/Mac/README.md" "$DEST/START HERE.md" 2>/dev/null; else cp "$HERE"/*.command "$DEST"/ 2>/dev/null; fi
  # bring along an existing data folder (PIN, keys, accounts) if this copy had one and the new home doesn't
  [ -d "$HERE/data" ] && [ ! -d "$DEST/data" ] && cp -R "$HERE/data" "$DEST/data"
  rm -f "$DEST"/*.bat; chmod +x "$DEST"/*.command; xattr -dr com.apple.quarantine "$DEST" 2>/dev/null
  bash "$DEST/Run at Startup (Mac).command" </dev/null >/dev/null 2>&1 || true
  for i in $(seq 1 15); do curl -s -o /dev/null --max-time 1 http://localhost:5757/healthz && break; sleep 1; done
  if curl -s -o /dev/null --max-time 1 http://localhost:5757/healthz; then
    echo "  Done! The Hub now lives in your home folder and runs in the background."
    echo "  You can delete the downloaded folder. Bookmark http://localhost:5757"
    open http://localhost:5757; exit 0
  fi
  echo "  Starting it here instead (leave this window open)…"; cd "$DEST"
fi
# If Run at Startup is on, start the quiet background copy (no window to keep open).
PLIST="$HOME/Library/LaunchAgents/com.oim.socialhub.plist"
if [ -f "$PLIST" ]; then
  launchctl unload "$PLIST" 2>/dev/null; launchctl load -w "$PLIST"
  for i in 1 2 3 4 5 6 7 8 9 10; do curl -s -o /dev/null --max-time 1 http://localhost:5757/healthz && break; sleep 1; done
  echo "OIM SOCIAL HUB is running in the background — you can close this window."
  open http://localhost:5757
  exit 0
fi
(sleep 1 && open http://localhost:5757) &
node server.js
