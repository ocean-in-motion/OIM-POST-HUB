#!/bin/bash
cd "$(dirname "$0")"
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
(sleep 1 && open http://localhost:5757) &
node server.js
