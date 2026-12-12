#!/bin/bash
# Downloads the newest OIM SOCIAL HUB from GitHub and installs it here. Your PIN, keys, accounts and history (the data folder) are kept.
cd "$(dirname "$0")"; [ -f server.js ] || cd ..  # works from the downloaded zip and from the GitHub "Code" download
xattr -dr com.apple.quarantine . 2>/dev/null
HUB="$(pwd)"; TMP="$(mktemp -d)"
echo; echo "  Downloading the latest OIM SOCIAL HUB…"
if ! curl -fsSL -o "$TMP/hub.zip" https://github.com/ocean-in-motion/OIM-POST-HUB/releases/latest/download/OIM-SOCIAL-HUB-Mac.zip; then
  echo "  Couldn't download the update. Check your internet connection."; read -n 1 -s -r; exit 1
fi
unzip -q "$TMP/hub.zip" -d "$TMP" && SRC="$TMP/OIM SOCIAL HUB"
if [ ! -f "$SRC/server.js" ]; then echo "  The download looks incomplete. Try again in a minute."; rm -rf "$TMP"; read -n 1 -s -r; exit 1; fi
if ! rsync -a --exclude data --exclude hub.log "$SRC"/ "$HUB"/; then echo "  Couldn't copy the update into this folder."; rm -rf "$TMP"; read -n 1 -s -r; exit 1; fi
rm -f "$HUB"/*.bat; rm -rf "$HUB/Mac" "$HUB/Windows"  # leftovers from older downloads
chmod +x "$HUB"/*.command; xattr -dr com.apple.quarantine "$HUB" 2>/dev/null
rm -rf "$TMP"
PLIST="$HOME/Library/LaunchAgents/com.oim.socialhub.plist"
if [ -f "$PLIST" ]; then launchctl unload "$PLIST" 2>/dev/null; launchctl load -w "$PLIST"; echo "  Restarted the Hub."; fi
echo "  ✓ Updated! Your PIN, accounts and history were kept."
echo "  If the Hub was open in a Terminal window, close that window and start it again."
echo; read -n 1 -s -r -p "  Press any key to close"
